import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await db.select().from(events).orderBy(asc(events.eventDate), asc(events.startTime)));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.title || !body.eventDate) {
      return Response.json({ error: "An event title and date are required." }, { status: 400 });
    }
    const [event] = await db.insert(events).values({
      title: String(body.title).slice(0, 200),
      description: String(body.description ?? "").slice(0, 2000),
      eventDate: String(body.eventDate),
      startTime: String(body.startTime ?? ""),
      endTime: String(body.endTime ?? ""),
      type: String(body.type ?? "personal"),
      color: String(body.color ?? "coral"),
    }).returning();
    return Response.json(event, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save this event." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const [event] = await db.update(events).set({ completed: Boolean(body.completed) })
    .where(eq(events.id, Number(body.id))).returning();
  return Response.json(event);
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  await db.delete(events).where(eq(events.id, id));
  return Response.json({ ok: true });
}