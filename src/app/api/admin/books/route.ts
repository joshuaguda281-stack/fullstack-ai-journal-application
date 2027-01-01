import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adminBooks } from "@/db/schema";
import { forbidden, getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2000) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (user.role !== "admin") return forbidden();
  return Response.json(await db.select().from(adminBooks).orderBy(desc(adminBooks.createdAt)));
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (user.role !== "admin") return forbidden();
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const author = String(body.author || "Unknown author").trim();
    const rights = String(body.rights || "").trim();
    if (!title || title.length > 300 || author.length > 300 || !rights || rights.length > 1000) {
      return Response.json({ error: "Add a title, author, and a short public-domain or distribution-rights note." }, { status: 400 });
    }
    if (!isHttpsUrl(body.sourceUrl) || !isHttpsUrl(body.readingUrl)) {
      return Response.json({ error: "Book and source links must be valid HTTPS URLs." }, { status: 400 });
    }
    if (body.coverUrl && !isHttpsUrl(body.coverUrl)) {
      return Response.json({ error: "The cover link must be a valid HTTPS URL." }, { status: 400 });
    }
    const [book] = await db.insert(adminBooks).values({
      title,
      author: author || "Unknown author",
      coverUrl: body.coverUrl ? String(body.coverUrl) : null,
      sourceUrl: body.sourceUrl,
      readingUrl: body.readingUrl,
      rights,
      createdBy: user.id,
    }).returning();
    return Response.json(book, { status: 201 });
  } catch (error) {
    console.error("Could not add catalog book", error);
    return Response.json({ error: "Could not add this book." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (user.role !== "admin") return forbidden();
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "A valid book id is required." }, { status: 400 });
  await db.delete(adminBooks).where(eq(adminBooks.id, id));
  return Response.json({ ok: true });
}
