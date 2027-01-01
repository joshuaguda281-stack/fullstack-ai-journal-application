import { desc, eq, ilike, or, and } from "drizzle-orm";
import { db } from "@/db";
import { adminBooks, savedBooks } from "@/db/schema";
import { getCurrentUser, unauthorized } from "@/lib/auth";
import { OFFLINE_BOOKS } from "@/lib/offline-book-content";

export const dynamic = "force-dynamic";

const offlineCatalogBooks = OFFLINE_BOOKS.map((book) => ({
  id: book.id,
  title: book.title,
  authors: [book.author],
  cover: null as string | null,
  subjects: ["Offline classic", "Public domain"],
  downloadCount: 0,
  languages: ["en"],
  textUrl: `/api/books/offline?id=${book.id}`,
  htmlUrl: null as string | null,
  formats: {},
  sourceUrl: book.sourceUrl,
  provider: "offline",
  offline: true,
}));

const fallbackBooks = [
  ...offlineCatalogBooks,
  { id: 1342, title: "Pride and Prejudice", authors: ["Jane Austen"], cover: "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg", subjects: ["Courtship -- Fiction", "England -- Fiction", "Sisters -- Fiction"], downloadCount: 75000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1342.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1342", sourceUrl: "https://www.gutenberg.org/ebooks/1342", provider: "gutenberg" },
  { id: 11, title: "Alice's Adventures in Wonderland", authors: ["Lewis Carroll"], cover: "https://www.gutenberg.org/cache/epub/11/pg11.cover.medium.jpg", subjects: ["Fantasy fiction", "Children's stories"], downloadCount: 60000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/11.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/11", sourceUrl: "https://www.gutenberg.org/ebooks/11", provider: "gutenberg" },
  { id: 84, title: "Frankenstein; Or, The Modern Prometheus", authors: ["Mary Wollstonecraft Shelley"], cover: "https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg", subjects: ["Science fiction", "Gothic fiction"], downloadCount: 52000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/84.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/84", sourceUrl: "https://www.gutenberg.org/ebooks/84", provider: "gutenberg" },
  { id: 1661, title: "The Adventures of Sherlock Holmes", authors: ["Arthur Conan Doyle"], cover: "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg", subjects: ["Detective and mystery stories", "Holmes, Sherlock -- Fiction"], downloadCount: 48000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1661.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1661", sourceUrl: "https://www.gutenberg.org/ebooks/1661", provider: "gutenberg" },
  { id: 2701, title: "Moby Dick; Or, The Whale", authors: ["Herman Melville"], cover: "https://www.gutenberg.org/cache/epub/2701/pg2701.cover.medium.jpg", subjects: ["Whaling -- Fiction", "Sea stories"], downloadCount: 42000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/2701.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/2701", sourceUrl: "https://www.gutenberg.org/ebooks/2701", provider: "gutenberg" },
  { id: 1080, title: "A Modest Proposal", authors: ["Jonathan Swift"], cover: "https://www.gutenberg.org/cache/epub/1080/pg1080.cover.medium.jpg", subjects: ["Satire", "Ireland -- History"], downloadCount: 21000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1080.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1080", sourceUrl: "https://www.gutenberg.org/ebooks/1080", provider: "gutenberg" },
  { id: 1260, title: "Jane Eyre: An Autobiography", authors: ["Charlotte Brontë"], cover: "https://www.gutenberg.org/cache/epub/1260/pg1260.cover.medium.jpg", subjects: ["Love stories", "Gothic fiction", "England -- Fiction"], downloadCount: 38000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/1260.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/1260", sourceUrl: "https://www.gutenberg.org/ebooks/1260", provider: "gutenberg" },
  { id: 174, title: "The Picture of Dorian Gray", authors: ["Oscar Wilde"], cover: "https://www.gutenberg.org/cache/epub/174/pg174.cover.medium.jpg", subjects: ["Didactic fiction", "Horror tales"], downloadCount: 36000, languages: ["en"], textUrl: "https://www.gutenberg.org/ebooks/174.txt.utf-8", htmlUrl: "https://www.gutenberg.org/ebooks/174", sourceUrl: "https://www.gutenberg.org/ebooks/174", provider: "gutenberg" },
];

function transformGutenberg(book: Record<string, any>) {
  const formats = book.formats || {};
  return {
    id: book.id,
    title: book.title,
    authors: (book.authors || []).map((author: any) => author.name.replace(/,\s*\d{4}.*$/, "")),
    cover: formats["image/jpeg"] || null,
    subjects: (book.subjects || []).slice(0, 5),
    downloadCount: book.download_count || 0,
    languages: book.languages || [],
    textUrl: formats["text/plain; charset=utf-8"] || formats["text/plain; charset=us-ascii"] || formats["text/plain"] || formats["text/html; charset=utf-8"] || formats["text/html"] || null,
    htmlUrl: formats["text/html; charset=utf-8"] || formats["text/html"] || null,
    formats,
    sourceUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
    provider: "gutenberg",
  };
}

function stableOpenLibraryId(key: string) {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) hash = (hash * 31 + key.charCodeAt(index)) | 0;
  return -(1_000_000_000 + (Math.abs(hash) % 1_000_000_000));
}

function transformOpenLibrary(book: Record<string, any>) {
  const sourceUrl = `https://openlibrary.org${book.key}`;
  const iaId = Array.isArray(book.ia) && typeof book.ia[0] === "string" ? book.ia[0] : null;
  const externalUrl = iaId ? `https://archive.org/details/${encodeURIComponent(iaId)}` : sourceUrl;
  return {
    id: stableOpenLibraryId(book.key),
    title: book.title,
    authors: Array.isArray(book.author_name) ? book.author_name : [],
    cover: book.cover_i ? `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg` : (iaId ? `https://archive.org/services/img/${encodeURIComponent(iaId)}` : null),
    subjects: Array.isArray(book.subject) ? book.subject.slice(0, 5) : [],
    downloadCount: 0,
    languages: [],
    textUrl: null,
    htmlUrl: null,
    externalUrl,
    formats: iaId ? { "application/pdf": `https://archive.org/details/${encodeURIComponent(iaId)}` } : {},
    sourceUrl,
    provider: "openlibrary",
  };
}

function stableArchiveId(identifier: string) {
  let hash = 0;
  for (let index = 0; index < identifier.length; index += 1) hash = (hash * 31 + identifier.charCodeAt(index)) | 0;
  return -(2_000_000_000 + (Math.abs(hash) % 100_000_000));
}

function transformInternetArchive(doc: Record<string, any>) {
  const identifier = String(doc.identifier);
  const creator = Array.isArray(doc.creator) ? doc.creator : doc.creator ? [String(doc.creator)] : [];
  const subjects = Array.isArray(doc.subject) ? doc.subject.slice(0, 5).map(String) : doc.subject ? [String(doc.subject)] : [];
  const sourceUrl = `https://archive.org/details/${encodeURIComponent(identifier)}`;
  return {
    id: stableArchiveId(identifier),
    title: String(doc.title || identifier),
    authors: creator.map(String),
    cover: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
    subjects,
    downloadCount: Number(doc.downloads) || 0,
    languages: [],
    textUrl: null,
    htmlUrl: null,
    externalUrl: sourceUrl,
    formats: { "application/pdf": sourceUrl },
    sourceUrl,
    provider: "internetarchive",
  };
}

function normalizeBookKey(title: string, authors: string[]) {
  const t = title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 60);
  const a = (authors[0] || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ")[0] || "";
  return `${t}|${a}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim().slice(0, 120);
  const topic = (searchParams.get("topic") || "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(500, Number(searchParams.get("page")) || 1));
  const catalogQuery = search || topic;
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (topic) params.set("topic", topic);
  if (page > 1) params.set("page", String(page));

  const gutenbergPromise = fetch(`https://gutendex.com/books?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 3600 },
  }).then(async (response) => {
    if (!response.ok) throw new Error("Project Gutenberg is unavailable");
    return response.json();
  }).catch(() => null);

  const openLibraryPromise = catalogQuery
    ? fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(catalogQuery)}&public_scan_b=true&limit=24&page=${page}&fields=key,title,author_name,cover_i,ebook_access,ia,subject`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(9000),
        next: { revalidate: 3600 },
      }).then(async (response) => {
        if (!response.ok) throw new Error("Open Library is unavailable");
        return response.json();
      }).catch(() => null)
    : Promise.resolve(null);

  const iaSafeQuery = catalogQuery.replace(/[()":\\]/g, " ").trim();
  const iaFilter = `(collection:(gutenberg OR standardebooks OR openstax OR mit_ocw OR americana) OR licenseurl:(*creativecommons* OR *publicdomain*)) AND -collection:(inlibrary OR printdisabled) AND mediatype:(texts) AND format:("Text PDF" OR "PDF")`;
  const iaQuery = iaSafeQuery ? `(${iaSafeQuery}) AND ${iaFilter}` : iaFilter;
  const iaParams = new URLSearchParams({
    q: iaQuery,
    "sort[]": "downloads desc",
    rows: "20",
    page: String(page),
    output: "json",
  });
  ["identifier", "title", "creator", "subject", "downloads"].forEach((field) => iaParams.append("fl[]", field));
  const internetArchivePromise = fetch(`https://archive.org/advancedsearch.php?${iaParams.toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(9000),
    next: { revalidate: 3600 },
  }).then(async (response) => {
    if (!response.ok) throw new Error("Internet Archive is unavailable");
    return response.json();
  }).catch(() => null);

  const pattern = catalogQuery ? `%${catalogQuery.replace(/[\\%_]/g, "")}%` : null;
  const adminQuery = Promise.resolve().then(() =>
    db.select().from(adminBooks).where(
      pattern
        ? or(ilike(adminBooks.title, pattern), ilike(adminBooks.author, pattern))
        : undefined
    ).orderBy(desc(adminBooks.createdAt)).limit(32)
  ).catch((error) => {
    console.warn("Curated catalog unavailable; continuing with external sources.", error instanceof Error ? error.message : error);
    return [];
  });
  const [gutenberg, openLibrary, internetArchive, localBooks] = await Promise.all([
    gutenbergPromise,
    openLibraryPromise,
    internetArchivePromise,
    adminQuery,
  ]);

  const anyExternalOnline = Boolean(gutenberg || openLibrary || internetArchive);
  const matchingLocalOffline = offlineCatalogBooks.filter((book) => !catalogQuery || `${book.title} ${book.authors.join(" ")} ${book.subjects.join(" ")}`.toLowerCase().includes(catalogQuery.toLowerCase()));
  const matchingFallback = fallbackBooks.filter((book) => !catalogQuery || `${book.title} ${book.authors.join(" ")} ${book.subjects.join(" ")}`.toLowerCase().includes(catalogQuery.toLowerCase()));

  const gutenbergBooks = gutenberg
    ? (gutenberg.results || []).map(transformGutenberg)
    : (!anyExternalOnline && page === 1 ? matchingFallback : []);
  const openLibraryBooks = (openLibrary?.docs || [])
    .filter((book: Record<string, any>) => book.ebook_access === "public" && typeof book.key === "string")
    .map(transformOpenLibrary);
  const internetArchiveBooks = (internetArchive?.response?.docs || [])
    .filter((doc: Record<string, any>) => typeof doc.identifier === "string" && typeof doc.title === "string")
    .map(transformInternetArchive);
  const curatedBooks = localBooks.map((book) => ({
    id: -book.id,
    title: book.title,
    authors: [book.author],
    cover: book.coverUrl,
    subjects: [book.rights],
    downloadCount: 0,
    languages: [],
    textUrl: null,
    htmlUrl: null,
    externalUrl: book.readingUrl,
    formats: {},
    sourceUrl: book.sourceUrl,
    provider: "admin",
  }));

  const combined = [
    ...(page === 1 ? curatedBooks : []),
    ...(page === 1 && anyExternalOnline ? matchingLocalOffline : []),
    ...gutenbergBooks,
    ...openLibraryBooks,
    ...internetArchiveBooks,
  ];
  const seen = new Set<string>();
  const books = combined.filter((book) => {
    const key = normalizeBookKey(book.title, book.authors || []);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const count = (gutenberg ? gutenberg.count || 0 : (!anyExternalOnline ? matchingFallback.length : 0))
    + (openLibrary?.numFound || 0)
    + (internetArchive?.response?.numFound || 0)
    + localBooks.length
    + (anyExternalOnline ? matchingLocalOffline.length : 0);
  const hasMore = Boolean(gutenberg?.next)
    || openLibraryBooks.length >= 24
    || internetArchiveBooks.length >= 20;

  return Response.json({
    books,
    count,
    hasMore,
    source: "Local classics, Project Gutenberg, Open Library, and Internet Archive open-access books",
    offline: !anyExternalOnline,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    const body = await request.json();
    const bookId = Number(body.id);
    const title = String(body.title || "").trim();
    if (!Number.isSafeInteger(bookId) || bookId === 0 || !title) {
      return Response.json({ error: "A valid book is required." }, { status: 400 });
    }
    const provider = ["gutenberg", "openlibrary", "internetarchive", "admin", "offline"].includes(body.provider) ? body.provider : "gutenberg";
    const sourceUrl = typeof body.sourceUrl === "string" ? body.sourceUrl : null;
    const readUrl = provider === "gutenberg" || provider === "offline"
      ? (typeof body.textUrl === "string" ? body.textUrl : null)
      : (typeof body.externalUrl === "string" ? body.externalUrl : null);
    const values = {
      userId: user.id,
      gutenbergId: bookId,
      sourceUrl,
      provider,
      title: title.slice(0, 500),
      author: Array.isArray(body.authors) ? body.authors.map(String).join(", ").slice(0, 500) : String(body.author || "Unknown author").slice(0, 500),
      coverUrl: typeof body.cover === "string" ? body.cover : null,
      readUrl,
      subjects: Array.isArray(body.subjects) ? body.subjects.slice(0, 12).map(String) : [],
      formats: body.formats && typeof body.formats === "object" ? body.formats : {},
      updatedAt: new Date(),
    };
    const [existing] = await db.select({ id: savedBooks.id }).from(savedBooks)
      .where(and(eq(savedBooks.userId, user.id), eq(savedBooks.gutenbergId, bookId))).limit(1);
    const [book] = existing
      ? await db.update(savedBooks).set(values).where(and(eq(savedBooks.id, existing.id), eq(savedBooks.userId, user.id))).returning()
      : await db.insert(savedBooks).values(values).returning();
    return Response.json(book);
  } catch (error) {
    console.error("Could not save library book", error);
    return Response.json({ error: "Could not save this book." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    const body = await request.json();
    const bookId = Number(body.id);
    if (!Number.isInteger(bookId) || bookId < 1) return Response.json({ error: "A valid saved-book id is required." }, { status: 400 });
    const status = ["saved", "reading", "finished"].includes(body.status) ? body.status : "reading";
    const [book] = await db.update(savedBooks).set({
      progress: Math.max(0, Math.min(100, Number(body.progress) || 0)),
      status,
      updatedAt: new Date(),
    }).where(and(eq(savedBooks.id, bookId), eq(savedBooks.userId, user.id))).returning();
    if (!book) return Response.json({ error: "Book not found in your library." }, { status: 404 });
    return Response.json(book);
  } catch (error) {
    console.error("Could not update reading progress", error);
    return Response.json({ error: "Could not update this book." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "A valid saved-book id is required." }, { status: 400 });
  await db.delete(savedBooks).where(and(eq(savedBooks.id, id), eq(savedBooks.userId, user.id)));
  return Response.json({ ok: true });
}
