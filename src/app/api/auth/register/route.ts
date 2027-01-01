import { isNull, sql } from "drizzle-orm";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { aiMessages, appSettings, entries, events, places, savedBooks, subjects, users } from "@/db/schema";
import { createSession, hashPassword, SESSION_COOKIE, SESSION_DURATION_SECONDS } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
      return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 12 || password.length > 1024) {
      return Response.json({ error: "Use a password between 12 and 1,024 characters." }, { status: 400 });
    }

    const isAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() === email;
    let role = "user";
    if (isAdminEmail) {
      const setupToken = process.env.ADMIN_SETUP_TOKEN || "";
      const providedToken = String(body.adminToken || "");
      if (setupToken.length < 32) {
        return Response.json({ error: "Administrator setup is not configured securely. Ask the site owner to configure it." }, { status: 503 });
      }
      const expectedHash = createHash("sha256").update(setupToken).digest();
      const providedHash = createHash("sha256").update(providedToken).digest();
      if (!timingSafeEqual(expectedHash, providedHash)) {
        return Response.json({ error: "The administrator setup code is incorrect." }, { status: 403 });
      }
      role = "admin";
    }
    const user = await db.transaction(async (tx) => {
      const [created] = await tx.insert(users).values({
        email,
        passwordHash: await hashPassword(password),
        role,
      }).onConflictDoNothing({ target: users.email }).returning({
        id: users.id,
        email: users.email,
        role: users.role,
      });
      if (!created) return null;

      if (role === "admin") {
        await tx.update(entries).set({ userId: created.id }).where(isNull(entries.userId));
        await tx.update(subjects).set({ userId: created.id }).where(isNull(subjects.userId));
        await tx.update(events).set({ userId: created.id }).where(isNull(events.userId));
        await tx.update(savedBooks).set({ userId: created.id }).where(isNull(savedBooks.userId));
        await tx.update(places).set({ userId: created.id }).where(isNull(places.userId));
        await tx.update(aiMessages).set({ userId: created.id }).where(isNull(aiMessages.userId));
        await tx.update(appSettings).set({
          userId: created.id,
          key: sql`${created.id}::text || ':' || ${appSettings.key}`,
        }).where(isNull(appSettings.userId));
      }
      return created;
    });
    if (!user) return Response.json({ error: "An account with that email already exists." }, { status: 409 });

    const session = await createSession(user.id);
    (await cookies()).set(SESSION_COOKIE, session.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
      expires: session.expiresAt,
    });
    return Response.json({ user: { id: user.id, email: user.email, isAdmin: user.role === "admin" } }, { status: 201 });
  } catch (error) {
    console.error("Account registration failed", error);
    return Response.json({ error: "Could not create your account." }, { status: 500 });
  }
}
