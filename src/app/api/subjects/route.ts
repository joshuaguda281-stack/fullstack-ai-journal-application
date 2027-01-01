import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { subjects } from "@/db/schema";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return Response.json(await db.select().from(subjects).where(eq(subjects.userId, user.id)).orderBy(asc(subjects.dayOfWeek), asc(subjects.startTime)));
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    if (!body.name || !body.startTime || !body.endTime) {
      return Response.json({ error: "Subject, start time, and end time are required." }, { status: 400 });
    }
    const [subject] = await db.insert(subjects).values({
      userId: user.id,
      name: String(body.name).slice(0, 120),
      code: String(body.code ?? "").slice(0, 32),
      dayOfWeek: Math.max(0, Math.min(6, Number(body.dayOfWeek) || 0)),
      startTime: String(body.startTime).slice(0, 5),
      endTime: String(body.endTime).slice(0, 5),
      room: String(body.room ?? "").slice(0, 120),
      teacher: String(body.teacher ?? "").slice(0, 120),
      color: String(body.color ?? "sage"),
    }).returning();
    return Response.json(subject, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save this subject." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    const [subject] = await db.update(subjects).set({
      name: String(body.name ?? ""),
      code: String(body.code ?? ""),
      dayOfWeek: Number(body.dayOfWeek),
      startTime: String(body.startTime),
      endTime: String(body.endTime),
      room: String(body.room ?? ""),
      teacher: String(body.teacher ?? ""),
      color: String(body.color ?? "sage"),
    }).where(and(eq(subjects.id, Number(body.id)), eq(subjects.userId, user.id))).returning();
    if (!subject) return Response.json({ error: "Subject not found." }, { status: 404 });
    return Response.json(subject);
  } catch {
    return Response.json({ error: "Could not update this subject." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = Number(new URL(request.url).searchParams.get("id"));
  await db.delete(subjects).where(and(eq(subjects.id, id), eq(subjects.userId, user.id)));
  return Response.json({ ok: true });
}