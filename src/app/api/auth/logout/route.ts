import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { hashToken, SESSION_COOKIE } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  try {
    if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  } catch (error) {
    console.error("Failed to remove session during logout", error);
  }
  cookieStore.delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
