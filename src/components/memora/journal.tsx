"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Check, ChevronRight, Clock3, Cpu, Download, Feather, Heart, MapPin, MoreHorizontal, PenLine, Plus, Search, Sparkles, Tag, Trash2, WandSparkles, X } from "lucide-react";
import type { Entry } from "@/db/schema";
import { cn, countWords, dateKey, excerpt, MOODS, prettyDate, stripHtml } from "@/lib/utils";
import { useMemora } from "./context";
import { RichTextEditor } from "./editor";
import { Badge, Button, EmptyState, IconButton, Input, Modal } from "./ui";

function plainToHtml(text: string) {
  return text.split(/\n{2,}/).map((paragraph) => `<p>${paragraph.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`).join("");
}

export function Journal() {
  const { entries, editorRequest, consumeEditorRequest, saveEntry, deleteEntry, toggleFavorite, toast, setView, settings } = useMemora();
  const [activeId, setActiveId] = useState<number | "new" | null>(null);
  const [search, setSearch] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [mobileEditor, setMobileEditor] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [entryDate, setEntryDate] = useState(dateKey());
  const [mood, setMood] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [location, setLocation] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [editorKey, setEditorKey] = useState(1);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [reflection, setReflection] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [insight, setInsight] = useState<{ engine: string; sentiment: string; readingMinutes: number; keywords: string[] } | null>(null);
  const requestRef = useRef<typeof editorRequest>(null);

  const activeEntry = typeof activeId === "number" ? entries.find((entry) => entry.id === activeId) : undefined;

  function loadEntry(entry: Entry) {
    setActiveId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setEntryDate(entry.entryDate);
    setMood(entry.mood);
    setTags(entry.tags || []);
    setLocation(entry.location || "");
    setIsFavorite(entry.isFavorite);
    setEditorKey((key) => key + 1);
    setLastSaved(null);
    setReflection("");
  }

  function newPage(date = dateKey()) {
    setActiveId("new");
    setTitle("");
    setContent("");
    setEntryDate(date);
    setMood(null);
    setTags([]);
    setLocation("");
    setIsFavorite(false);
    setEditorKey((key) => key + 1);
    setLastSaved(null);
    setReflection("");
    setMobileEditor(true);
  }

  useEffect(() => {
    if (!editorRequest || requestRef.current === editorRequest) return;
    requestRef.current = editorRequest;
    const timeout = window.setTimeout(() => {
      if (editorRequest.entryId) {
        const entry = entries.find((item) => item.id === editorRequest.entryId);
        if (entry) {
          loadEntry(entry);
          setMobileEditor(true);
        }
        consumeEditorRequest();
      } else {
        newPage(editorRequest.date || dateKey());
        consumeEditorRequest();
      }
    }, 0);
    return () => window.clearTimeout(timeout);
    // The request nonce identifies a one-time navigation action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorRequest, entries]);

  useEffect(() => {
    if (activeId !== null || !entries.length || editorRequest) return;
    const timeout = window.setTimeout(() => loadEntry(entries[0]), 0);
    return () => window.clearTimeout(timeout);
    // Loading the first page is a one-time empty-selection fallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, editorRequest, activeId]);

  useEffect(() => {
    const plain = stripHtml(content);
    const timeout = window.setTimeout(async () => {
      if (plain.length < 3) { setInsight(null); return; }
      try {
        const response = await fetch("/api/insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: plain }) });
        if (response.ok) setInsight(await response.json());
      } catch {}
    }, plain.length < 3 ? 0 : 900);
    return () => window.clearTimeout(timeout);
  }, [content]);

  const filtered = useMemo(() => entries.filter((entry) => {
    if (favoritesOnly && !entry.isFavorite) return false;
    if (!search.trim()) return true;
    const haystack = `${entry.title} ${entry.plainText} ${entry.tags.join(" ")}`.toLowerCase();
    return haystack.includes(search.toLowerCase());
  }), [entries, favoritesOnly, search]);

  async function save() {
    const plain = stripHtml(content);
    if (!title.trim() && !plain.trim()) { toast("Write a few words before saving your page.", "error"); return; }
    setSaving(true);
    const saved = await saveEntry({
      id: typeof activeId === "number" ? activeId : undefined,
      title: title.trim() || `Thoughts on ${prettyDate(entryDate, { month: "short", day: "numeric" })}`,
      content,
      entryDate,
      mood,
      tags,
      location: location || null,
      isFavorite,
      wordCount: countWords(plain),
    });
    setSaving(false);
    if (saved) {
      setActiveId(saved.id);
      setLastSaved(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      setMobileEditor(false);
    }
  }

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") { event.preventDefault(); void save(); }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });

  async function runAI(action: "reflect" | "enhance" | "title") {
    if (!settings.aiEnabled) { toast("Sage is paused. Enable the AI companion in Settings.", "error"); return; }
    const plain = stripHtml(content);
    if (!plain.trim()) { toast("Write something first, then Sage can help.", "error"); return; }
    setAiBusy(action);
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, text: plain }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (action === "reflect") { setReflection(data.reply); setAiOpen(true); }
      if (action === "enhance") { setContent(plainToHtml(data.reply)); setEditorKey((key) => key + 1); toast("Sage polished your page. You can still undo the change."); }
      if (action === "title") setTitle(data.reply.replace(/["”]/g, ""));
    } catch (error) { toast(error instanceof Error ? error.message : "Sage could not help right now", "error"); }
    setAiBusy(null);
  }

  function addTag() {
    const value = tagInput.trim().replace(/^#/, "");
    if (value && !tags.includes(value) && tags.length < 12) setTags([...tags, value]);
    setTagInput("");
  }

  function exportEntry() {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>body{max-width:720px;margin:60px auto;padding:20px;font:18px/1.8 Georgia,serif;color:#23352e}h1{font-size:40px}small{color:#718078}</style></head><body><h1>${title || "Untitled page"}</h1><small>${prettyDate(entryDate)} · ${mood || "Journal"} ${tags.map((tag) => `#${tag}`).join(" ")}</small><hr>${content}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${(title || "memora-entry").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.html`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function remove() {
    if (typeof activeId === "number") await deleteEntry(activeId);
    setDeleteOpen(false);
    setActiveId(null);
    setMobileEditor(false);
    if (entries.length > 1) {
      const next = entries.find((entry) => entry.id !== activeId);
      if (next) loadEntry(next);
      else newPage();
    } else newPage();
  }

  const showEditor = activeId !== null;

  return <div className="view-stack journal-view">
    <header className="page-header journal-header"><div><p className="eyebrow">Your private pages</p><h1>Journal</h1><p className="page-subtitle">Write freely. Notice patterns. Remember what matters.</p></div><Button onClick={() => newPage()}><Plus size={17} /> New page</Button></header>

    <div className={cn("journal-layout", mobileEditor && "mobile-editor-open")}>
      <aside className="journal-sidebar">
        <div className="journal-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your pages…" aria-label="Search journal entries" />{search && <button onClick={() => setSearch("")} aria-label="Clear search"><X size={15} /></button>}</div>
        <div className="journal-filter-row"><span>{entries.length} page{entries.length === 1 ? "" : "s"}</span><button className={cn(favoritesOnly && "active")} onClick={() => setFavoritesOnly(!favoritesOnly)}><Heart size={13} fill={favoritesOnly ? "currentColor" : "none"} /> Favorites</button></div>
        <div className="journal-entry-list">
          {filtered.map((entry) => {
            const moodInfo = MOODS.find((item) => item.id === entry.mood);
            return <button key={entry.id} className={cn("journal-entry-item", activeId === entry.id && "active")} onClick={() => { loadEntry(entry); setMobileEditor(true); }}>
              <span className="journal-entry-date"><strong>{new Date(`${entry.entryDate}T12:00:00`).getDate()}</strong><small>{new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(`${entry.entryDate}T12:00:00`))}</small></span>
              <span className="journal-entry-info"><strong>{entry.title || "Untitled page"}</strong><span>{excerpt(entry.plainText, 64) || "No words yet…"}</span><small>{moodInfo?.emoji} {entry.wordCount} words {entry.isFavorite && <Heart size={10} fill="currentColor" />}</small></span>
            </button>;
          })}
          {!filtered.length && <div className="journal-list-empty"><Search size={22} /><p>{search ? "No pages match your search." : "No pages here yet."}</p></div>}
        </div>
      </aside>

      <main className="journal-editor-panel">
        {!showEditor ? <EmptyState icon={<Feather size={30} />} title="A page for this moment" description="Choose a page from your journal, or begin a new one." action={<Button onClick={() => newPage()}><PenLine size={16} /> Start writing</Button>} /> : <>
          <div className="editor-topbar">
            <button className="mobile-back" onClick={() => setMobileEditor(false)}><ArrowLeft size={17} /> All pages</button>
            <div className="save-status">{saving ? "Saving…" : lastSaved ? <><Check size={14} /> Saved at {lastSaved}</> : <><span className="privacy-dot" /> Private & secure</>}</div>
            <div className="editor-top-actions">
              <IconButton label={isFavorite ? "Remove from favorites" : "Add to favorites"} onClick={() => setIsFavorite(!isFavorite)}><Heart size={17} fill={isFavorite ? "#D77D72" : "none"} color={isFavorite ? "#D77D72" : "currentColor"} /></IconButton>
              <IconButton label="Export page" onClick={exportEntry}><Download size={17} /></IconButton>
              {typeof activeId === "number" && <IconButton label="Delete page" onClick={() => setDeleteOpen(true)}><Trash2 size={17} /></IconButton>}
              <Button size="sm" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save page"}</Button>
            </div>
          </div>
          <div className="editor-scroll">
            <div className="page-meta-row">
              <Input className="entry-date-input" type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} aria-label="Entry date" />
              <div className="mood-picker" aria-label="How are you feeling?">{MOODS.map((item) => <button key={item.id} title={item.label} className={cn("mood-button", mood === item.id && "active")} onClick={() => setMood(mood === item.id ? null : item.id)}>{item.emoji}</button>)}</div>
            </div>
            <div className="title-row"><input className="entry-title-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give this page a title…" aria-label="Entry title" /><IconButton label="Suggest a title with Sage" onClick={() => runAI("title")} disabled={aiBusy === "title"}><WandSparkles size={18} /></IconButton></div>
            <div className="entry-location"><MapPin size={14} /><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Add a place or memory location" aria-label="Entry location" /></div>
            <RichTextEditor value={content} resetKey={`${activeId}-${editorKey}`} onChange={setContent} />
            <div className="entry-bottom-meta">
              <div className="tag-editor"><Tag size={15} />{tags.map((tag) => <span className="tag-chip" key={tag}>#{tag}<button onClick={() => setTags(tags.filter((item) => item !== tag))} aria-label={`Remove ${tag}`}><X size={11} /></button></span>)}<input value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addTag(); } }} onBlur={addTag} placeholder={tags.length ? "Add tag" : "Add a tag…"} /></div>
              {insight && <div className="cpp-insight"><Cpu size={14} /><span><strong>{insight.engine}</strong> · {insight.sentiment} · {insight.readingMinutes} min read</span>{insight.keywords.slice(0, 3).map((word) => <Badge key={word}>{word}</Badge>)}</div>}
            </div>
            <div className="ai-writing-actions"><div><Sparkles size={17} /><span><strong>Sage can sit with this page</strong><small>Get a gentle reflection or polish your words without losing your voice.</small></span></div><div><Button variant="secondary" size="sm" onClick={() => runAI("reflect")} disabled={Boolean(aiBusy)}><Sparkles size={14} /> {aiBusy === "reflect" ? "Reflecting…" : "Reflect with Sage"}</Button><Button variant="soft" size="sm" onClick={() => runAI("enhance")} disabled={Boolean(aiBusy)}><WandSparkles size={14} /> {aiBusy === "enhance" ? "Polishing…" : "Polish writing"}</Button></div></div>
          </div>
        </>}
      </main>
    </div>

    <Modal open={aiOpen} onClose={() => setAiOpen(false)} title="A reflection from Sage" description="A gentle perspective, not a judgment."><div className="sage-reflection"><Sparkles size={22} /><div>{reflection.split("\n").filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div></div><div className="modal-actions"><Button variant="secondary" onClick={() => setAiOpen(false)}>Close</Button><Button onClick={() => { setAiOpen(false); setView("companion"); }}>Continue with Sage</Button></div></Modal>
    <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Let this page go?" description="This entry will be permanently removed from your journal."><div className="modal-actions"><Button variant="secondary" onClick={() => setDeleteOpen(false)}>Keep it</Button><Button variant="danger" onClick={remove}><Trash2 size={15} /> Delete page</Button></div></Modal>
  </div>;
}