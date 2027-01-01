"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookMarked, BookOpen, Check, ChevronLeft, ChevronRight, Download, ExternalLink, LibraryBig, LoaderCircle, Minus, Plus, Search, Sparkles, Star, Type, X } from "lucide-react";
import type { SavedBook } from "@/db/schema";
import { cn, excerpt } from "@/lib/utils";
import { useMemora, type LibraryBook } from "./context";
import { Badge, Button, Card, EmptyState, IconButton, Modal, ProgressRing } from "./ui";

const TOPICS = ["All", "Fiction", "Adventure", "Mystery", "Poetry", "Philosophy", "Science", "History", "Children", "Love"];
type BookView = LibraryBook & { savedId?: number; progress?: number };

function savedToView(book: SavedBook): BookView {
  return { id: book.gutenbergId, savedId: book.id, title: book.title, authors: [book.author], cover: book.coverUrl, subjects: book.subjects, downloadCount: 0, languages: [], textUrl: book.readUrl, htmlUrl: book.readUrl, formats: book.formats as Record<string, string>, progress: book.progress, sourceUrl: book.gutenbergId === 14838 ? "https://www.gutenberg.org/ebooks/14838" : book.gutenbergId === 900002 ? "https://www.gutenberg.org/ebooks/160" : `https://www.gutenberg.org/ebooks/${book.gutenbergId}`, offline: Boolean(book.readUrl?.startsWith("/")) };
}

function BookCover({ book }: { book: BookView }) {
  const [failed, setFailed] = useState(false);
  if (book.cover && !failed) return <img src={book.cover} alt={`Cover of ${book.title}`} loading="lazy" onError={() => setFailed(true)} />;
  return <span className="book-cover-fallback"><BookOpen size={34} /><strong>{book.title}</strong><small>{book.authors.join(", ") || "Public-domain classic"}</small></span>;
}

export function Library() {
  const { books, saveBook, removeBook, updateBook, toast } = useMemora();
  const [tab, setTab] = useState<"discover" | "library">("discover");
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<LibraryBook[]>([]);
  const [count, setCount] = useState(0);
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

  async function loadBooks(nextSearch = activeQuery, nextTopic = topic, nextPage = page) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage) });
      if (nextSearch) params.set("search", nextSearch);
      if (nextTopic !== "All") params.set("topic", nextTopic);
      const response = await fetch(`/api/books?${params.toString()}`);
      const data = await response.json();
      setResults(data.books || []);
      setCount(data.count || 0);
      setOffline(Boolean(data.offline));
    } catch { toast("The book catalog is unavailable right now.", "error"); }
    setLoading(false);
  }

  useEffect(() => { void loadBooks("", "All", 1); }, []);

  function search(event?: React.FormEvent) {
    event?.preventDefault();
    setActiveQuery(query);
    setPage(1);
    void loadBooks(query, topic, 1);
  }

  function chooseTopic(nextTopic: string) {
    setTopic(nextTopic);
    setPage(1);
    void loadBooks(activeQuery, nextTopic, 1);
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

  const displayedBooks: BookView[] = tab === "discover" ? results : books.map(savedToView);

  return <div className="view-stack library-view">
    <header className="page-header"><div><p className="eyebrow">Read beyond the ordinary</p><h1>Library</h1><p className="page-subtitle">Discover and read full-length books from Project Gutenberg’s open collection.</p></div><Button variant={tab === "library" ? "primary" : "secondary"} onClick={() => setTab(tab === "discover" ? "library" : "discover")}><BookMarked size={17} /> My library <Badge className="count-badge">{books.length}</Badge></Button></header>

    <section className="library-hero">
      <div><span className="library-hero-icon"><LibraryBig size={27} /></span><p className="eyebrow">A world of stories</p><h2>Find a book that feels like it was written for you.</h2><p>Search more than 70,000 free eBooks by title, author, or subject. Read the full text right here.</p></div>
      <form className="book-search" onSubmit={search}><Search size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, authors, ideas…" aria-label="Search books" /><Button type="submit">Search</Button></form>
      <BookOpen className="library-watermark" strokeWidth={0.7} />
    </section>

    <div className="library-tabs"><button className={cn(tab === "discover" && "active")} onClick={() => setTab("discover")}><Sparkles size={15} /> Discover</button><button className={cn(tab === "library" && "active")} onClick={() => setTab("library")}><BookMarked size={15} /> My library</button>{offline && tab === "discover" && <span className="offline-note">Showing our offline classics collection</span>}</div>

    {tab === "discover" && <div className="topic-row">{TOPICS.map((item) => <button key={item} className={cn("topic-chip", topic === item && "active")} onClick={() => chooseTopic(item)}>{item}</button>)}</div>}

    {tab === "discover" && <div className="results-meta"><span>{loading ? "Searching the shelves…" : `${count.toLocaleString()} books found${activeQuery ? ` for “${activeQuery}”` : topic !== "All" ? ` in ${topic}` : " · timeless favorites"}`}</span><span>Full text · Free · Legal</span></div>}

    {loading && tab === "discover" ? <div className="book-grid">{Array.from({ length: 8 }).map((_, index) => <div className="book-skeleton" key={index}><div /><span /><small /></div>)}</div> : displayedBooks.length ? <div className="book-grid">{displayedBooks.map((book) => {
      const saved = "savedId" in book ? books.find((item) => item.id === book.savedId) : isSaved(book);
      return <article className="book-card" key={`${tab}-${book.id}`}>
        <button className="book-cover-wrap" onClick={() => setSelected(book)}>{book.cover ? <img src={book.cover} alt={`Cover of ${book.title}`} loading="lazy" /> : <span className="book-cover-fallback"><BookOpen size={34} /><strong>{book.title}</strong><small>{book.authors.join(", ")}</small></span>}<span className="book-cover-shine" /></button>
        <div className="book-card-info"><button onClick={() => setSelected(book)}><strong>{book.title}</strong></button><span>{book.authors.join(", ") || "Unknown author"}</span><div className="book-card-meta">{book.downloadCount > 0 && <small><Star size={11} /> {book.downloadCount > 1000 ? `${Math.round(book.downloadCount / 1000)}k` : book.downloadCount} reads</small>}{saved && <Badge className="saved-badge"><Check size={10} /> Saved</Badge>}</div>{saved && book.progress !== undefined && book.progress > 0 && <div className="book-progress"><span style={{ width: `${book.progress}%` }} /></div>}</div>
      </article>;
    })}</div> : <Card><EmptyState icon={<BookMarked size={30} />} title={tab === "library" ? "Your shelf is waiting" : "No books found on this shelf"} description={tab === "library" ? "Save books while you explore, and they’ll be right here when you’re ready to read." : "Try a different title, author, or subject."} action={<Button onClick={() => tab === "library" ? setTab("discover") : chooseTopic("All")}>{tab === "library" ? "Explore books" : "Browse classics"}</Button>} /></Card>}

    {tab === "discover" && !loading && results.length > 0 && <div className="pagination"><Button variant="secondary" size="sm" disabled={page === 1} onClick={() => changePage(page - 1)}><ChevronLeft size={15} /> Previous</Button><span>Page {page}{count ? ` of ${Math.ceil(count / 32)}` : ""}</span><Button variant="secondary" size="sm" disabled={results.length < 32} onClick={() => changePage(page + 1)}>Next <ChevronRight size={15} /></Button></div>}

    <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Book details" wide>
      {selected && <div className="book-detail"><div className="book-detail-cover"><BookCover book={selected} /></div><div className="book-detail-copy"><p className="eyebrow">{selected.offline ? "Included complete public-domain edition" : `Project Gutenberg eBook #${selected.id}`}</p><h2>{selected.title}</h2><p className="book-author">by {selected.authors.join(", ") || "Unknown author"}</p><div className="book-detail-stats"><span><strong>{selected.downloadCount ? `${Math.round(selected.downloadCount / 1000)}k` : "Classic"}</strong><small>readers</small></span><span><strong>{selected.languages[0]?.toUpperCase() || "EN"}</strong><small>language</small></span><span><strong>Free</strong><small>full text</small></span></div><p className="book-detail-description">{selected.subjects.length ? `A public-domain edition exploring ${selected.subjects.slice(0, 3).join(", ").toLowerCase()}. Add it to your shelf or start reading the complete text now.` : "A complete public-domain book from the Project Gutenberg collection, free to read and keep."}</p><div className="subject-tags">{selected.subjects.slice(0, 5).map((subject) => <Badge key={subject}>{excerpt(subject, 35)}</Badge>)}</div><div className="book-detail-actions"><Button onClick={() => { setSelected(null); void openReader(selected); }}><BookOpen size={16} /> Read full book</Button>{isSaved(selected) ? <Button variant="secondary" onClick={() => { const saved = isSaved(selected); if (saved) void removeBook(saved.id); setSelected(null); }}><Check size={16} /> Saved to library</Button> : <Button variant="secondary" onClick={() => { void saveBook(selected); }}><BookMarked size={16} /> Add to library</Button>}</div><a className="source-link" href={selected.sourceUrl || `https://www.gutenberg.org/ebooks/${selected.id}`} target="_blank" rel="noreferrer">View original record <ExternalLink size={13} /></a></div></div>}
    </Modal>

    <Modal open={Boolean(reader)} onClose={closeReader} title={reader?.title || "Reader"} wide>
      {reader && <div className={`reader-shell reader-${readerTheme}`}>
        <div className="reader-toolbar"><div className="reader-book-meta"><BookOpen size={18} /><span><strong>{reader.title}</strong><small>{reader.authors.join(", ")}</small></span></div><div className="reader-controls"><div className="reader-font-controls"><Type size={14} /><IconButton label="Smaller text" onClick={() => setFontSize(Math.max(15, fontSize - 1))}><Minus size={14} /></IconButton><span>{fontSize}</span><IconButton label="Larger text" onClick={() => setFontSize(Math.min(28, fontSize + 1))}><Plus size={14} /></IconButton></div><select className="reader-theme-select" value={readerTheme} onChange={(event) => setReaderTheme(event.target.value as any)} aria-label="Reader theme"><option value="paper">Paper</option><option value="sepia">Sepia</option><option value="night">Night</option></select></div></div>
        {readerLoading ? <div className="reader-loading"><LoaderCircle className="spin" size={30} /><h3>Opening the book…</h3><p>Fetching the complete text from Project Gutenberg.</p></div> : readerError ? <EmptyState icon={<BookOpen size={30} />} title="This edition needs another door" description={readerError} action={<a className="button button-primary button-md" href={`https://www.gutenberg.org/ebooks/${reader.id}`} target="_blank" rel="noreferrer">Open original book <ExternalLink size={15} /></a>} /> : <div className="reader-content" style={{ fontSize }} onScroll={(event) => { const element = event.currentTarget; if (element.scrollHeight > element.clientHeight) setProgress(Math.min(100, Math.round((element.scrollTop / (element.scrollHeight - element.clientHeight)) * 100))); }}><pre>{readerText}</pre></div>}
        <div className="reader-footer"><span>{progress}% through this reading session</span><input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(Number(event.target.value))} aria-label="Reading progress" /><Button size="sm" onClick={saveProgress} disabled={!isSaved(reader) && !reader.savedId}>{isSaved(reader) || reader.savedId ? "Save progress" : "Add to library to track"}</Button></div>
      </div>}
    </Modal>
  </div>;
}