import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { places } from "@/db/schema";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return Response.json(await db.select().from(places).where(eq(places.userId, user.id)).orderBy(desc(places.createdAt)));
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    if (!body.name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return Response.json({ error: "A place name and valid coordinates are required." }, { status: 400 });
    }
    const [place] = await db.insert(places).values({
      userId: user.id,
      name: String(body.name).slice(0, 200),
      address: String(body.address ?? "").slice(0, 500),
      latitude,
      longitude,
      note: String(body.note ?? "").slice(0, 2000),
      category: String(body.category ?? "memory"),
    }).returning();
    return Response.json(place, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save this place." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = Number(new URL(request.url).searchParams.get("id"));
  await db.delete(places).where(and(eq(places.id, id), eq(places.userId, user.id)));
  return Response.json({ ok: true });
}