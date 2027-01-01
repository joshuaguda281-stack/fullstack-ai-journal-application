import { eq } from "drizzle-orm";
import { db } from "@/db";
import { savedBooks } from "@/db/schema";

export const dynamic = "force-dynamic";

const fallbackBooks = [
  { id: 1342, title: "Pride and Prejudice", authors: ["Jane Austen"], cover: "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg", subjects: ["Courtship -- Fiction", "England -- Fiction", "Sisters -- Fiction"], downloadCount: 75000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1342.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1342" },
  { id: 11, title: "Alice's Adventures in Wonderland", authors: ["Lewis Carroll"], cover: "https://www.gutenberg.org/cache/epub/11/pg11.cover.medium.jpg", subjects: ["Fantasy fiction", "Children's stories"], downloadCount: 60000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/11.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/11" },
  { id: 84, title: "Frankenstein; Or, The Modern Prometheus", authors: ["Mary Wollstonecraft Shelley"], cover: "https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg", subjects: ["Science fiction", "Gothic fiction"], downloadCount: 52000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/84.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/84" },
  { id: 1661, title: "The Adventures of Sherlock Holmes", authors: ["Arthur Conan Doyle"], cover: "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg", subjects: ["Detective and mystery stories", "Holmes, Sherlock -- Fiction"], downloadCount: 48000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1661.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1661" },
  { id: 2701, title: "Moby Dick; Or, The Whale", authors: ["Herman Melville"], cover: "https://www.gutenberg.org/cache/epub/2701/pg2701.cover.medium.jpg", subjects: ["Whaling -- Fiction", "Sea stories"], downloadCount: 42000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/2701.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/2701" },
  { id: 1080, title: "A Modest Proposal", authors: ["Jonathan Swift"], cover: "https://www.gutenberg.org/cache/epub/1080/pg1080.cover.medium.jpg", subjects: ["Satire", "Ireland -- History"], downloadCount: 21000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1080.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1080" },
  { id: 1260, title: "Jane Eyre: An Autobiography", authors: ["Charlotte Brontë"], cover: "https://www.gutenberg.org/cache/epub/1260/pg1260.cover.medium.jpg", subjects: ["Love stories", "Gothic fiction", "England -- Fiction"], downloadCount: 38000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1260.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1260" },
  { id: 174, title: "The Picture of Dorian Gray", authors: ["Oscar Wilde"], cover: "https://www.gutenberg.org/cache/epub/174/pg174.cover.medium.jpg", subjects: ["Didactic fiction", "Horror tales"], downloadCount: 36000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/174.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/174" },
];

function transform(book: Record<string, any>) {
  const formats = book.formats || {};
  return {
    id: book.id,
    title: book.title,
    authors: (book.authors || []).map((author: any) => author.name.replace(/,\s*\d{4}.*$/, "")),
    cover: formats["image/jpeg"] || null,
    subjects: (book.subjects || []).slice(0, 5),
    bookshelves: book.bookshelves || [],
    downloadCount: book.download_count || 0,
    languages: book.languages || [],
    textUrl: formats["text/plain; charset=utf-8"] || formats["text/plain; charset=us-ascii"] || formats["text/plain"] || formats["text/html; charset=utf-8"] || formats["text/html"] || null,
    htmlUrl: formats["text/html; charset=utf-8"] || formats["text/html"] || null,
    formats,
    sourceUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const topic = searchParams.get("topic")?.trim() || "";
  const page = searchParams.get("page") || "1";
  try {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (topic) params.set("topic", topic);
    if (page !== "1") params.set("page", page);
    const response = await fetch(`https://gutendex.com/books?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error("Book service unavailable");
    const data = await response.json();
    return Response.json({
      books: (data.results || []).map(transform),
      count: data.count || 0,
      next: data.next,
      previous: data.previous,
      source: "Project Gutenberg",
    });
  } catch {
    const query = `${search} ${topic}`.toLowerCase();
    const books = fallbackBooks.filter((book) => !query || `${book.title} ${book.authors.join(" ")} ${book.subjects.join(" ")}`.toLowerCase().includes(query));
    return Response.json({ books: books.length ? books : fallbackBooks, count: books.length || fallbackBooks.length, next: null, previous: null, source: "Project Gutenberg", offline: true });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const gutenbergId = Number(body.id);
    if (!gutenbergId) return Response.json({ error: "A valid book is required." }, { status: 400 });
    const values = {
      gutenbergId,
      title: String(body.title || "Untitled"),
      author: Array.isArray(body.authors) ? body.authors.join(", ") : String(body.author || "Unknown author"),
      coverUrl: body.cover || null,
      readUrl: body.textUrl || body.htmlUrl || `https://www.gutenberg.org/ebooks/${gutenbergId}`,
      subjects: Array.isArray(body.subjects) ? body.subjects.slice(0, 12) : [],
      formats: body.formats || {},
      updatedAt: new Date(),
    };
    const [book] = await db.insert(savedBooks).values(values).onConflictDoUpdate({
      target: savedBooks.gutenbergId,
      set: values,
    }).returning();
    return Response.json(book);
  } catch {
    return Response.json({ error: "Could not save this book." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const [book] = await db.update(savedBooks).set({
    progress: Math.max(0, Math.min(100, Number(body.progress) || 0)),
    status: String(body.status || "reading"),
    updatedAt: new Date(),
  }).where(eq(savedBooks.id, Number(body.id))).returning();
  return Response.json(book);
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  await db.delete(savedBooks).where(eq(savedBooks.id, id));
  return Response.json({ ok: true });
}