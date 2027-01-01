import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const prefix = `${user.id}:`;
  const rows = await db.select().from(appSettings).where(eq(appSettings.userId, user.id));
  return Response.json(Object.fromEntries(rows.map((row) => [row.key.slice(prefix.length), row.value])));
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    const key = String(body.key ?? "").slice(0, 64);
    const value = String(body.value ?? "").slice(0, 2000);
    if (!key) return Response.json({ error: "A setting key is required." }, { status: 400 });
    const scopedKey = `${user.id}:${key}`;
    await db.insert(appSettings).values({ userId: user.id, key: scopedKey, value }).onConflictDoUpdate({
      target: appSettings.key,
      set: { userId: user.id, value, updatedAt: new Date() },
    });
    return Response.json({ key, value });
  } catch {
    return Response.json({ error: "Could not save this setting." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const key = new URL(request.url).searchParams.get("key");
  if (key) await db.delete(appSettings).where(and(eq(appSettings.key, `${user.id}:${key}`), eq(appSettings.userId, user.id)));
  return Response.json({ ok: true });
}