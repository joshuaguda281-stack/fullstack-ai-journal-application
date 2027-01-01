import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings } from "@/db/schema";

export async function GET() {
  const rows = await db.select().from(appSettings);
  return Response.json(Object.fromEntries(rows.map((row) => [row.key, row.value])));
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const key = String(body.key ?? "").slice(0, 64);
    const value = String(body.value ?? "").slice(0, 2000);
    if (!key) return Response.json({ error: "A setting key is required." }, { status: 400 });
    await db.insert(appSettings).values({ key, value }).onConflictDoUpdate({
      target: appSettings.key,
      set: { value, updatedAt: new Date() },
    });
    return Response.json({ key, value });
  } catch {
    return Response.json({ error: "Could not save this setting." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const key = new URL(request.url).searchParams.get("key");
  if (key) await db.delete(appSettings).where(eq(appSettings.key, key));
  return Response.json({ ok: true });
}