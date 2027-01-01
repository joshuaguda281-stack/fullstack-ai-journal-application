import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { places } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await db.select().from(places).orderBy(desc(places.createdAt)));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    if (!body.name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return Response.json({ error: "A place name and valid coordinates are required." }, { status: 400 });
    }
    const [place] = await db.insert(places).values({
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
  const id = Number(new URL(request.url).searchParams.get("id"));
  await db.delete(places).where(eq(places.id, id));
  return Response.json({ ok: true });
}