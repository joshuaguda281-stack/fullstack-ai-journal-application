import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { subjects } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await db.select().from(subjects).orderBy(asc(subjects.dayOfWeek), asc(subjects.startTime)));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name || !body.startTime || !body.endTime) {
      return Response.json({ error: "Subject, start time, and end time are required." }, { status: 400 });
    }
    const [subject] = await db.insert(subjects).values({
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
    }).where(eq(subjects.id, Number(body.id))).returning();
    return Response.json(subject);
  } catch {
    return Response.json({ error: "Could not update this subject." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  await db.delete(subjects).where(eq(subjects.id, id));
  return Response.json({ ok: true });
}