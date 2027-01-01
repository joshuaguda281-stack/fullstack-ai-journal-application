import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  clearLoginAttempts,
  createSession,
  getCurrentUser,
  mergeGuestData,
  recordLoginAttempt,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const attempt = await recordLoginAttempt(email);
    if (!attempt.allowed) {
      return Response.json({ error: "Unable to sign in right now. Try again later." }, { status: 429 });
    }
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || user.role === "guest" || !(await verifyPassword(password, user.passwordHash))) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const currentUser = await getCurrentUser();
    if (currentUser?.role === "guest") await mergeGuestData(currentUser.id, user.id);
    await clearLoginAttempts(attempt.key);
    await setSessionCookie(await createSession(user.id));
    return Response.json({ user: { id: user.id, email: user.email, isAdmin: user.role === "admin", isGuest: false } });
  } catch (error) {
    console.error("Sign-in failed", error);
    return Response.json({ error: "Could not sign in right now." }, { status: 500 });
  }
}
