import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { entries } from "@/db/schema";
import { countWords, dateKey, stripHtml } from "@/lib/utils";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const rows = await db.select().from(entries).where(eq(entries.userId, user.id)).orderBy(desc(entries.entryDate), desc(entries.updatedAt));
  return Response.json(rows);
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    const content = typeof body.content === "string" ? body.content : "";
    const plainText = stripHtml(content);
    const [entry] = await db.insert(entries).values({
      userId: user.id,
      title: String(body.title ?? "").slice(0, 240),
      content,
      plainText,
      entryDate: body.entryDate || dateKey(),
      mood: body.mood || null,
      tags: Array.isArray(body.tags) ? body.tags.slice(0, 12).map(String) : [],
      location: body.location || null,
      isFavorite: Boolean(body.isFavorite),
      wordCount: countWords(plainText),
    }).returning();
    return Response.json(entry, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save this entry." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    const id = Number(body.id);
    if (!id) return Response.json({ error: "Entry id is required." }, { status: 400 });
    const content = typeof body.content === "string" ? body.content : "";
    const plainText = stripHtml(content);
    const [entry] = await db.update(entries).set({
      title: String(body.title ?? "").slice(0, 240),
      content,
      plainText,
      entryDate: body.entryDate || dateKey(),
      mood: body.mood || null,
      tags: Array.isArray(body.tags) ? body.tags.slice(0, 12).map(String) : [],
      location: body.location || null,
      isFavorite: Boolean(body.isFavorite),
      wordCount: countWords(plainText),
      updatedAt: new Date(),
    }).where(and(eq(entries.id, id), eq(entries.userId, user.id))).returning();
    if (!entry) return Response.json({ error: "Entry not found." }, { status: 404 });
    return Response.json(entry);
  } catch {
    return Response.json({ error: "Could not update this entry." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return Response.json({ error: "Entry id is required." }, { status: 400 });
  await db.delete(entries).where(and(eq(entries.id, id), eq(entries.userId, user.id)));
  return Response.json({ ok: true });
}