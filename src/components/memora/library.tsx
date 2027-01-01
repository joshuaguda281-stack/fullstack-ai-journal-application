"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookMarked, BookOpen, Check, ChevronLeft, ChevronRight, ExternalLink, LibraryBig, LoaderCircle, Minus, Plus, Search, Sparkles, Star, Trash2, Type, X } from "lucide-react";
import type { SavedBook } from "@/db/schema";
import { cn, excerpt } from "@/lib/utils";
import { useMemora, type LibraryBook } from "./context";
import { Badge, Button, Card, EmptyState, Field, IconButton, Input, Modal } from "./ui";

const TOPICS = ["All", "Fiction", "Adventure", "Mystery", "Poetry", "Philosophy", "Science", "History", "Children", "Love"];
type BookView = LibraryBook & { savedId?: number; progress?: number };

function savedToView(book: SavedBook): BookView {
  const provider = book.provider || "gutenberg";
  return {
    id: book.gutenbergId,
    savedId: book.id,
    title: book.title,
    authors: [book.author],
    cover: book.coverUrl,
    subjects: book.subjects,
    downloadCount: 0,
    languages: [],
    textUrl: provider === "gutenberg" || provider === "offline" ? book.readUrl : null,
    htmlUrl: null,
    externalUrl: provider === "admin" || provider === "internetarchive" || provider === "openlibrary" ? book.readUrl || undefined : undefined,
    formats: book.formats as Record<string, string>,
    progress: book.progress,
    sourceUrl: book.sourceUrl || `https://www.gutenberg.org/ebooks/${book.gutenbergId}`,
    provider,
    offline: Boolean(book.readUrl?.startsWith("/")),
  };
}

function BookCover({ book }: { book: BookView }) {
  const [failed, setFailed] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element
  if (book.cover && !failed) return <img src={book.cover} alt={`Cover of ${book.title}`} loading="lazy" onError={() => setFailed(true)} />;
  return <span className="book-cover-fallback"><BookOpen size={34} /><strong>{book.title}</strong><small>{book.authors.join(", ") || "Public-domain classic"}</small></span>;
}

export function Library() {
  const { books, saveBook, removeBook, updateBook, toast, user } = useMemora();
  const [tab, setTab] = useState<"discover" | "library">("discover");
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<LibraryBook[]>([]);
  const [count, setCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [selected, setSelected] = useState<BookView | null>(null);
  const [reader, setReader] = useState<BookView | null>(null);
  const [readerText, setReaderText] = useState("");
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerError, setReaderError] = useState("");
  const [fontSize, setFontSize] = useState(19);
  const [readerTheme, setReaderTheme] = useState<"paper" | "sepia" | "night">("paper");
  const [progress, setProgress] = useState(0);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminBooks, setAdminBooks] = useState<{ id: number; title: string; author: string; rights: string }[]>([]);
  const [adminForm, setAdminForm] = useState({ title: "", author: "", sourceUrl: "", readingUrl: "", coverUrl: "", rights: "" });
  const [adminSaving, setAdminSaving] = useState(false);

  const loadBooks = useCallback(async (nextSearch: string, nextTopic: string, nextPage: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage) });
      if (nextSearch) params.set("search", nextSearch);
      if (nextTopic !== "All") params.set("topic", nextTopic);
      const response = await fetch(`/api/books?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The book catalog is unavailable right now.");
      setResults(data.books || []);
      setCount(data.count || 0);
      setHasMore(Boolean(data.hasMore));
      setOffline(Boolean(data.offline));
    } catch (error) {
      setResults([]);
      setCount(0);
      setHasMore(false);
      toast(error instanceof Error ? error.message : "The book catalog is unavailable right now.", "error");
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadBooks("", "All", 1); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadBooks]);
  useEffect(() => {
    if (!user?.isAdmin) return;
    void fetch("/api/admin/books").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setAdminBooks(data);
    }).catch(() => toast("Could not load the curated book catalog.", "error"));
  }, [user?.isAdmin, toast]);

  function search(event?: React.FormEvent) {
    event?.preventDefault();
    const nextQuery = query.trim();
    setActiveQuery(nextQuery);
    setTopic("All");
    setPage(1);
    void loadBooks(nextQuery, "All", 1);
  }

  function chooseTopic(nextTopic: string) {
    setTopic(nextTopic);
    setQuery("");
    setActiveQuery("");
    setPage(1);
    void loadBooks("", nextTopic, 1);
  }

  function changePage(next: number) {
    setPage(next);
    void loadBooks(activeQuery, topic, next);
    window.scrollTo({ top: 220, behavior: "smooth" });
  }

  function isSaved(book: LibraryBook) {
    return books.find((item) => item.gutenbergId === book.id);
  }

  async function openReader(book: BookView) {
    if (book.provider !== "gutenberg" && !book.offline) {
      const target = book.externalUrl || book.sourceUrl;
      if (target) window.open(target, "_blank", "noopener,noreferrer");
      else toast("This edition does not have a reading link.", "error");
      return;
    }
    setReader(book);
    setProgress(book.progress || 0);
    setReaderText("");
    setReaderError("");
    const url = book.textUrl || book.htmlUrl;
    if (!url) { setReaderError("This edition does not have a readable full-text format."); return; }
    setReaderLoading(true);
    try {
      const response = await fetch(url.startsWith("/") ? url : `/api/books/read?url=${encodeURIComponent(url)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setReaderText(data.text);
      const saved = book.savedId ? books.find((item) => item.id === book.savedId) : isSaved(book);
      if (saved && saved.status === "saved") await updateBook(saved, { status: "reading", progress: saved.progress });
    } catch (error) { setReaderError(error instanceof Error ? error.message : "Could not load this book."); }
    setReaderLoading(false);
  }

  async function saveProgress() {
    const saved = reader?.savedId ? books.find((item) => item.id === reader.savedId) : reader ? isSaved(reader) : null;
    if (saved) {
      await updateBook(saved, { progress, status: progress >= 100 ? "finished" : "reading" });
      toast(progress >= 100 ? "Book marked as finished. Lovely reading!" : "Reading progress saved");
    }
  }

  function closeReader() {
    if (reader) void saveProgress();
    setReader(null);
  }

  async function addAdminBook(event: React.FormEvent) {
    event.preventDefault();
    setAdminSaving(true);
    try {
      const response = await fetch("/api/admin/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not add this book.");
      setAdminBooks((current) => [data, ...current]);
      setAdminForm({ title: "", author: "", sourceUrl: "", readingUrl: "", coverUrl: "", rights: "" });
      toast("Book added to the shared catalog");
      void loadBooks(activeQuery, topic, page);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not add this book.", "error");
    } finally {
      setAdminSaving(false);
    }
  }

  async function removeAdminBook(id: number) {
    try {
      const response = await fetch(`/api/admin/books?id=${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove this book.");
      setAdminBooks((current) => current.filter((book) => book.id !== id));
      void loadBooks(activeQuery, topic, page);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not remove this book.", "error");
    }
  }

  const displayedBooks: BookView[] = tab === "discover" ? results : books.map(savedToView);

  return <div className="view-stack library-view">
    <header className="page-header"><div><p className="eyebrow">Read beyond the ordinary</p><h1>Library</h1><p className="page-subtitle">Search public-domain and openly available books, plus curated reading links.</p></div><div className="library-header-actions">{user?.isAdmin && <Button variant="secondary" onClick={() => setAdminOpen((open) => !open)}>{adminOpen ? "Close catalog tools" : "Manage catalog"}</Button>}<Button variant={tab === "library" ? "primary" : "secondary"} onClick={() => setTab(tab === "discover" ? "library" : "discover")}><BookMarked size={17} /> My library <Badge className="count-badge">{books.length}</Badge></Button></div></header>

    <section className="library-hero">
      <div><span className="library-hero-icon"><LibraryBig size={27} /></span><p className="eyebrow">A world of stories</p><h2>Find a book that feels like it was written for you.</h2><p>Search local offline classics, Project Gutenberg, Open Library, and Internet Archive public-domain &amp; open-license books (including free PDFs).</p></div>
      <form className="book-search" onSubmit={search}><Search size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, authors, ideas…" aria-label="Search books" /><Button type="submit">Search</Button></form>
      <BookOpen className="library-watermark" strokeWidth={0.7} />
    </section>

    {user?.isAdmin && adminOpen && <Card className="admin-book-panel">
      <div><p className="eyebrow">Administrator</p><h2>Curate the shared library</h2><p>Add books only when they are public domain, openly licensed, or you have permission to share them. Readers open your authorized reading or PDF link directly.</p></div>
      <form className="admin-book-form" onSubmit={(event) => void addAdminBook(event)}>
        <Field label="Book title"><Input required maxLength={300} value={adminForm.title} onChange={(event) => setAdminForm({ ...adminForm, title: event.target.value })} /></Field>
        <Field label="Author"><Input maxLength={300} value={adminForm.author} onChange={(event) => setAdminForm({ ...adminForm, author: event.target.value })} /></Field>
        <Field label="Authorized reading or PDF URL"><Input type="url" required placeholder="https://" value={adminForm.readingUrl} onChange={(event) => setAdminForm({ ...adminForm, readingUrl: event.target.value })} /></Field>
        <Field label="Source / rights record URL"><Input type="url" required placeholder="https://" value={adminForm.sourceUrl} onChange={(event) => setAdminForm({ ...adminForm, sourceUrl: event.target.value })} /></Field>
        <Field label="Cover image URL (optional)"><Input type="url" placeholder="https://" value={adminForm.coverUrl} onChange={(event) => setAdminForm({ ...adminForm, coverUrl: event.target.value })} /></Field>
        <Field label="Rights basis"><Input required maxLength={1000} placeholder="Public domain, CC BY 4.0, or permission details" value={adminForm.rights} onChange={(event) => setAdminForm({ ...adminForm, rights: event.target.value })} /></Field>
        <Button type="submit" disabled={adminSaving}>{adminSaving ? "Adding…" : "Add to shared catalog"}</Button>
      </form>
      {adminBooks.length > 0 && <div className="admin-book-list">{adminBooks.map((book) => <div key={book.id}><span><strong>{book.title}</strong><small>{book.author} · {book.rights}</small></span><button aria-label={`Remove ${book.title}`} onClick={() => void removeAdminBook(book.id)}><Trash2 size={15} /></button></div>)}</div>}
    </Card>}

    <div className="library-tabs"><button className={cn(tab === "discover" && "active")} onClick={() => setTab("discover")}><Sparkles size={15} /> Discover</button><button className={cn(tab === "library" && "active")} onClick={() => setTab("library")}><BookMarked size={15} /> My library</button>{offline && tab === "discover" && <span className="offline-note">Showing our offline classics collection</span>}</div>

    {tab === "discover" && <div className="topic-row">{TOPICS.map((item) => <button key={item} className={cn("topic-chip", topic === item && "active")} onClick={() => chooseTopic(item)}>{item}</button>)}</div>}

    {tab === "discover" && <div className="results-meta"><span>{loading ? "Searching the shelves…" : `${count.toLocaleString()} books found${activeQuery ? ` for “${activeQuery}”` : topic !== "All" ? ` in ${topic}` : " · timeless favorites"}`}</span><span>Full text · Free · Legal</span></div>}

    {loading && tab === "discover" ? <div className="book-grid">{Array.from({ length: 8 }).map((_, index) => <div className="book-skeleton" key={index}><div /><span /><small /></div>)}</div> : displayedBooks.length ? <div className="book-grid">{displayedBooks.map((book) => {
      const saved = "savedId" in book ? books.find((item) => item.id === book.savedId) : isSaved(book);
      return <article className="book-card" key={`${tab}-${book.provider || "gutenberg"}-${book.id}`}>
        <button className="book-cover-wrap" onClick={() => setSelected(book)}><BookCover book={book} /><span className="book-cover-shine" /></button>
        <div className="book-card-info"><button onClick={() => setSelected(book)}><strong>{book.title}</strong></button><span>{book.authors.join(", ") || "Unknown author"}</span><div className="book-card-meta">{book.downloadCount > 0 && <small><Star size={11} /> {book.downloadCount > 1000 ? `${Math.round(book.downloadCount / 1000)}k` : book.downloadCount} reads</small>}{saved && <Badge className="saved-badge"><Check size={10} /> Saved</Badge>}</div>{saved && book.progress !== undefined && book.progress > 0 && <div className="book-progress"><span style={{ width: `${book.progress}%` }} /></div>}</div>
      </article>;
    })}</div> : <Card><EmptyState icon={<BookMarked size={30} />} title={tab === "library" ? "Your shelf is waiting" : "No books found on this shelf"} description={tab === "library" ? "Save books while you explore, and they’ll be right here when you’re ready to read." : "Try a different title, author, or subject."} action={<Button onClick={() => tab === "library" ? setTab("discover") : chooseTopic("All")}>{tab === "library" ? "Explore books" : "Browse classics"}</Button>} /></Card>}

    {tab === "discover" && !loading && results.length > 0 && <div className="pagination"><Button variant="secondary" size="sm" disabled={page === 1} onClick={() => changePage(page - 1)}><ChevronLeft size={15} /> Previous</Button><span>Page {page}{count ? ` of ${Math.max(1, Math.ceil(count / 32))}` : ""}</span><Button variant="secondary" size="sm" disabled={!hasMore} onClick={() => changePage(page + 1)}>Next <ChevronRight size={15} /></Button></div>}

    <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Book details" wide>
      {selected && <div className="book-detail"><div className="book-detail-cover"><BookCover book={selected} /></div><div className="book-detail-copy"><p className="eyebrow">{selected.offline ? "Included public-domain edition" : selected.provider === "openlibrary" ? "Open Library · public-access edition" : selected.provider === "internetarchive" ? "Internet Archive · free PDF & online reader" : selected.provider === "admin" ? "Curated reading link" : `Project Gutenberg eBook #${selected.id}`}</p><h2>{selected.title}</h2><p className="book-author">by {selected.authors.join(", ") || "Unknown author"}</p><div className="book-detail-stats"><span><strong>{selected.downloadCount ? `${Math.round(selected.downloadCount / 1000)}k` : "Free"}</strong><small>{selected.downloadCount ? "readers" : "access"}</small></span><span><strong>{selected.languages[0]?.toUpperCase() || "Open"}</strong><small>{selected.languages.length ? "language" : "edition"}</small></span><span><strong>{selected.provider === "internetarchive" || selected.formats?.["application/pdf"] ? "PDF" : "Free"}</strong><small>source link</small></span></div><p className="book-detail-description">{selected.subjects.length ? `Available edition with topics including ${selected.subjects.slice(0, 3).join(", ").toLowerCase()}. Confirm regional rights and access terms on the source site.` : "Open the authorized edition from its source. Availability and regional rights are determined by the source provider."}</p><div className="subject-tags">{selected.subjects.slice(0, 5).map((subject) => <Badge key={subject}>{excerpt(subject, 35)}</Badge>)}</div><div className="book-detail-actions">{selected.provider === "gutenberg" || selected.offline ? <Button onClick={() => { setSelected(null); void openReader(selected); }}><BookOpen size={16} /> Read full book</Button> : <a className="button button-primary button-md" href={selected.externalUrl || selected.sourceUrl} target="_blank" rel="noopener noreferrer">{selected.provider === "internetarchive" ? "Open free PDF / reader" : "Open free edition"} <ExternalLink size={15} /></a>}{isSaved(selected) ? <Button variant="secondary" onClick={() => { const saved = isSaved(selected); if (saved) void removeBook(saved.id); setSelected(null); }}><Check size={16} /> Saved to library</Button> : <Button variant="secondary" onClick={() => { void saveBook(selected); }}><BookMarked size={16} /> Add to library</Button>}</div><a className="source-link" href={selected.sourceUrl || `https://www.gutenberg.org/ebooks/${selected.id}`} target="_blank" rel="noopener noreferrer">View source and rights <ExternalLink size={13} /></a></div></div>}
    </Modal>

    <Modal open={Boolean(reader)} onClose={closeReader} title={reader?.title || "Reader"} wide>
      {reader && <div className={`reader-shell reader-${readerTheme}`}>
        <div className="reader-toolbar"><div className="reader-book-meta"><BookOpen size={18} /><span><strong>{reader.title}</strong><small>{reader.authors.join(", ")}</small></span></div><div className="reader-controls"><div className="reader-font-controls"><Type size={14} /><IconButton label="Smaller text" onClick={() => setFontSize(Math.max(15, fontSize - 1))}><Minus size={14} /></IconButton><span>{fontSize}</span><IconButton label="Larger text" onClick={() => setFontSize(Math.min(28, fontSize + 1))}><Plus size={14} /></IconButton></div><select className="reader-theme-select" value={readerTheme} onChange={(event) => setReaderTheme(event.target.value as any)} aria-label="Reader theme"><option value="paper">Paper</option><option value="sepia">Sepia</option><option value="night">Night</option></select></div></div>
        {readerLoading ? <div className="reader-loading"><LoaderCircle className="spin" size={30} /><h3>Opening the book…</h3><p>Fetching the complete text from Project Gutenberg.</p></div> : readerError ? <EmptyState icon={<BookOpen size={30} />} title="This edition needs another door" description={readerError} action={<a className="button button-primary button-md" href={reader?.sourceUrl || `https://www.gutenberg.org/ebooks/${reader?.id}`} target="_blank" rel="noopener noreferrer">Open original book <ExternalLink size={15} /></a>} /> : <div className="reader-content" style={{ fontSize }} onScroll={(event) => { const element = event.currentTarget; if (element.scrollHeight > element.clientHeight) setProgress(Math.min(100, Math.round((element.scrollTop / (element.scrollHeight - element.clientHeight)) * 100))); }}><pre>{readerText}</pre></div>}
        <div className="reader-footer"><span>{progress}% through this reading session</span><input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(Number(event.target.value))} aria-label="Reading progress" /><Button size="sm" onClick={saveProgress} disabled={!isSaved(reader) && !reader.savedId}>{isSaved(reader) || reader.savedId ? "Save progress" : "Add to library to track"}</Button></div>
      </div>}
    </Modal>
  </div>;
}