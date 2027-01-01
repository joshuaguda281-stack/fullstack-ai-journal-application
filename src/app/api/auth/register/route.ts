import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser, hashPassword, createSession, setSessionCookie } from "@/lib/auth";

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

    const currentUser = await getCurrentUser();
    if (currentUser && currentUser.role !== "guest") {
      return Response.json({ error: "Sign out before creating another account." }, { status: 409 });
    }
    const passwordHash = await hashPassword(password);
    let account: { id: number; email: string; role: string } | null;
    try {
      account = await db.transaction(async (tx) => {
        if (currentUser) {
          const [converted] = await tx.update(users).set({
            email,
            passwordHash,
            role: "user",
          }).where(and(eq(users.id, currentUser.id), eq(users.role, "guest"))).returning({
            id: users.id,
            email: users.email,
            role: users.role,
          });
          return converted || null;
        }
        const [created] = await tx.insert(users).values({
          email,
          passwordHash,
          role: "user",
        }).onConflictDoNothing({ target: users.email }).returning({
          id: users.id,
          email: users.email,
          role: users.role,
        });
        return created || null;
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
        return Response.json({ error: "An account with that email already exists." }, { status: 409 });
      }
      throw error;
    }
    if (!account) return Response.json({ error: "An account with that email already exists." }, { status: 409 });

    if (!currentUser) await setSessionCookie(await createSession(account.id));
    return Response.json({
      user: { id: account.id, email: account.email, isAdmin: false, isGuest: false },
    }, { status: 201 });
  } catch (error) {
    console.error("Account registration failed", error);
    return Response.json({ error: "Could not create your account." }, { status: 500 });
  }
}
