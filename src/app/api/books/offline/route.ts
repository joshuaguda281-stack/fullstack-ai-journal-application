import { OFFLINE_BOOKS } from "@/lib/offline-book-content";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  const book = OFFLINE_BOOKS.find((item) => item.id === id);
  if (!book) return Response.json({ error: "This offline edition is not available." }, { status: 404 });
  return Response.json({
    text: book.text,
    title: book.title,
    author: book.author,
    sourceUrl: book.sourceUrl,
    format: "text",
    offline: true,
  });
}