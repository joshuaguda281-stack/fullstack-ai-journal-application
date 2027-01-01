import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  SESSION_COOKIE,
  SESSION_DURATION_SECONDS,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const session = await createSession(user.id);
    (await cookies()).set(SESSION_COOKIE, session.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
      expires: session.expiresAt,
    });
    return Response.json({ user: { id: user.id, email: user.email, isAdmin: user.role === "admin" } });
  } catch (error) {
    console.error("Sign-in failed", error);
    return Response.json({ error: "Could not sign in right now." }, { status: 500 });
  }
}
