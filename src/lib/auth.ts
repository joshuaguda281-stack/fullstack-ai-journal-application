import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lt, lte, notExists, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { aiMessages, appSettings, authLoginAttempts, entries, events, places, savedBooks, sessions, subjects, users } from "@/db/schema";

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = "memora_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;
const MAX_LOGIN_ATTEMPTS = 5;

export type AuthUser = {
  id: number;
  email: string;
  role: string;
};

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64) as Buffer;
  return `${salt.toString("hex")}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [saltHex, keyHex] = storedHash.split(":");
  if (!saltHex || !keyHex || !/^[0-9a-f]{32}$/.test(saltHex) || !/^[0-9a-f]{128}$/.test(keyHex)) {
    return false;
  }
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length) as Buffer;
  return timingSafeEqual(expected, actual);
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);
  await db.delete(sessions).where(lte(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function setSessionCookie(session: { token: string; expiresAt: Date }) {
  (await cookies()).set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
    expires: session.expiresAt,
  });
}

export async function createGuestSession(): Promise<AuthUser> {
  const now = new Date();
  const guestCutoff = new Date(now.getTime() - SESSION_DURATION_SECONDS * 1000);
  await db.delete(users).where(and(
    eq(users.role, "guest"),
    lt(users.createdAt, guestCutoff),
    notExists(db.select({ tokenHash: sessions.tokenHash }).from(sessions)
      .where(and(eq(sessions.userId, users.id), gt(sessions.expiresAt, now)))),
  ));
  const [guest] = await db.insert(users).values({
    email: `guest-${randomUUID()}@guest.memora.invalid`,
    passwordHash: "",
    role: "guest",
  }).returning({ id: users.id, email: users.email, role: users.role });
  const session = await createSession(guest.id);
  await setSessionCookie(session);
  return guest;
}

export async function mergeGuestData(guestUserId: number, accountUserId: number) {
  if (guestUserId === accountUserId) return;
  await db.transaction(async (tx) => {
    await tx.execute(sql`DELETE FROM saved_books AS guest
      USING saved_books AS account_book
      WHERE guest.user_id = ${guestUserId}
        AND account_book.user_id = ${accountUserId}
        AND guest.gutenberg_id = account_book.gutenberg_id`);
    await tx.update(entries).set({ userId: accountUserId }).where(eq(entries.userId, guestUserId));
    await tx.update(subjects).set({ userId: accountUserId }).where(eq(subjects.userId, guestUserId));
    await tx.update(events).set({ userId: accountUserId }).where(eq(events.userId, guestUserId));
    await tx.update(savedBooks).set({ userId: accountUserId }).where(eq(savedBooks.userId, guestUserId));
    await tx.update(places).set({ userId: accountUserId }).where(eq(places.userId, guestUserId));
    await tx.update(aiMessages).set({ userId: accountUserId }).where(eq(aiMessages.userId, guestUserId));
    await tx.execute(sql`DELETE FROM app_settings AS guest
      USING app_settings AS account_setting
      WHERE guest.user_id = ${guestUserId}
        AND account_setting.user_id = ${accountUserId}
        AND substring(guest.key from position(':' in guest.key) + 1)
          = substring(account_setting.key from position(':' in account_setting.key) + 1)`);
    await tx.update(appSettings).set({
      userId: accountUserId,
      key: sql`${accountUserId}::text || ':' || substring(${appSettings.key} from position(':' in ${appSettings.key}) + 1)`,
    }).where(eq(appSettings.userId, guestUserId));
    await tx.delete(users).where(and(eq(users.id, guestUserId), eq(users.role, "guest")));
  });
}

export async function recordLoginAttempt(email: string) {
  const key = createHash("sha256").update(email).digest("hex");
  const now = new Date();
  const resetBefore = new Date(now.getTime() - 15 * 60 * 1000);
  const [attempt] = await db.insert(authLoginAttempts).values({
    key,
    attempts: 1,
    windowStartedAt: now,
  }).onConflictDoUpdate({
    target: authLoginAttempts.key,
    set: {
      attempts: sql`CASE WHEN ${authLoginAttempts.windowStartedAt} < ${resetBefore} THEN 1 ELSE ${authLoginAttempts.attempts} + 1 END`,
      windowStartedAt: sql`CASE WHEN ${authLoginAttempts.windowStartedAt} < ${resetBefore} THEN ${now} ELSE ${authLoginAttempts.windowStartedAt} END`,
    },
  }).returning({ attempts: authLoginAttempts.attempts });
  await db.delete(authLoginAttempts).where(lt(authLoginAttempts.windowStartedAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)));
  return { key, allowed: attempt.attempts <= MAX_LOGIN_ATTEMPTS };
}

export async function clearLoginAttempts(key: string) {
  await db.delete(authLoginAttempts).where(eq(authLoginAttempts.key, key));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({
    id: users.id,
    email: users.email,
    role: users.role,
  }).from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row || null;
}

export function unauthorized() {
  return Response.json({ error: "Please sign in to continue." }, { status: 401 });
}

export function forbidden() {
  return Response.json({ error: "Not found." }, { status: 404 });
}
