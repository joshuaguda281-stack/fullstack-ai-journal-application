"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, BookOpen, Brain, Check, Cpu, Feather, LoaderCircle, MessageCircleHeart, PenLine, RefreshCw, Send, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { useMemora } from "./context";
import { Badge, Button, Card, IconButton, Modal } from "./ui";
import { dateKey, getDailyPrompt, MOODS } from "@/lib/utils";

const STARTERS = [
  { icon: <MessageCircleHeart size={19} />, title: "Help me untangle this", text: "I have a lot on my mind and I don’t know where to start." },
  { icon: <Brain size={19} />, title: "Notice a pattern", text: "What patterns have you noticed in my recent journal entries?" },
  { icon: <Feather size={19} />, title: "A prompt for today", text: "Give me a thoughtful prompt to help me reflect on today." },
  { icon: <WandSparkles size={19} />, title: "A gentler perspective", text: "Can you help me see something I’m struggling with more gently?" },
];

export function Companion() {
  const { messages, entries, settings, addMessage, clearMessages, openNewEntry, toast } = useMemora();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [insight, setInsight] = useState<{ engine: string; sentiment: string; wordCount: number; keywords: string[] } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const temporaryId = useRef(-1);

  useEffect(() => {
    const latest = entries.find((entry) => entry.plainText.length > 2);
    if (!latest) return;
    fetch("/api/insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: latest.plainText }) })
      .then((response) => response.ok ? response.json() : null)
      .then(setInsight)
      .catch(() => null);
  }, [entries]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  async function send(text = input) {
    const message = text.trim();
    if (!message || sending) return;
    if (!settings.aiEnabled) { toast("Sage is paused. You can enable the companion in Settings.", "error"); return; }
    setInput("");
    addMessage({ id: temporaryId.current--, role: "user", content: message, createdAt: new Date() });
    setSending(true);
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "chat", message }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      addMessage({ id: temporaryId.current--, role: "assistant", content: data.reply, createdAt: new Date() });
    } catch (error) {
      addMessage({ id: temporaryId.current--, role: "assistant", content: "I’m having trouble connecting right now, but your words are still here. You could take one slow breath and try again in a moment.", createdAt: new Date() });
      toast(error instanceof Error ? error.message : "Sage could not respond", "error");
    }
    setSending(false);
  }

  return <div className="view-stack companion-view">
    <header className="page-header"><div><p className="eyebrow">A thoughtful conversation</p><h1>Sage, your AI companion</h1><p className="page-subtitle">A private space to reflect, find words, and notice what’s within.</p></div><Button variant="secondary" onClick={() => setClearOpen(true)} disabled={!messages.length}><RefreshCw size={16} /> New conversation</Button></header>

    <div className="companion-layout">
      <Card className="chat-card">
        {!settings.aiEnabled ? <div className="companion-paused"><span><Sparkles size={28} /></span><h2>Sage is taking a quiet break</h2><p>You can turn the AI companion back on whenever you’d like. Your journal and all your other tools remain available.</p><Button onClick={() => window.dispatchEvent(new CustomEvent("memora-open-settings"))}>Open settings</Button></div> : <>
          <div className="chat-messages" ref={scrollRef}>
            {messages.length === 0 && <div className="sage-welcome"><div className="sage-orb"><Sparkles size={30} /></div><p className="eyebrow">Hello, I’m Sage</p><h2>What would you like to make a little lighter?</h2><p>We can explore a feeling, find a pattern in your pages, or simply start with one honest sentence.</p><div className="starter-grid">{STARTERS.map((starter) => <button key={starter.title} onClick={() => send(starter.text)}><span>{starter.icon}</span><strong>{starter.title}</strong><small>{starter.text}</small></button>)}</div></div>}
            {messages.map((message) => <div key={`${message.id}-${message.createdAt}`} className={`chat-message ${message.role === "user" ? "user" : "assistant"}`}>{message.role === "assistant" && <span className="chat-avatar"><Sparkles size={15} /></span>}<div className="chat-bubble"><p>{message.content}</p><small>{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small></div></div>)}
            {sending && <div className="chat-message assistant"><span className="chat-avatar"><Sparkles size={15} /></span><div className="chat-bubble typing"><i /><i /><i /></div></div>}
          </div>
          <div className="chat-composer"><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Write what’s on your mind…" rows={1} aria-label="Message Sage" /><button className="send-button" onClick={() => send()} disabled={!input.trim() || sending} aria-label="Send message"><ArrowUp size={19} /></button></div>
          <p className="chat-disclaimer">Sage is an AI and can make mistakes. It offers reflection, not medical advice. Your OpenAI key is never exposed to the browser.</p>
        </>}
      </Card>

      <aside className="companion-sidebar">
        <Card className="sage-prompt-card"><Sparkles size={22} /><p className="eyebrow">Today’s gentle nudge</p><h3>{getDailyPrompt(dateKey())}</h3><Button variant="light" size="sm" onClick={() => openNewEntry(dateKey())}><PenLine size={14} /> Write about this</Button></Card>
        <Card>
          <div className="card-heading"><div><p className="eyebrow">Writing signals</p><h3>{insight ? insight.sentiment : "Your latest page"}</h3></div><Cpu size={19} /></div>
          {insight ? <><p className="muted-copy">Your {insight.engine === "C++17" ? "C++ insight engine" : "local insight engine"} noticed a <strong>{insight.sentiment}</strong> tone across {insight.wordCount} words.</p><div className="keyword-cloud">{insight.keywords.map((keyword) => <Badge key={keyword}>{keyword}</Badge>)}</div><div className="signal-note"><Cpu size={13} /> Analyzed privately by your app’s C++ engine</div></> : <p className="muted-copy">Write a journal page and Sage will help you notice the themes and emotional texture of your words.</p>}
        </Card>
        <Card>
          <div className="card-heading"><div><p className="eyebrow">Your inner weather</p><h3>Recent moods</h3></div></div>
          <div className="mood-history">{entries.filter((entry) => entry.mood).slice(0, 7).reverse().map((entry) => { const mood = MOODS.find((item) => item.id === entry.mood); return <div key={entry.id} title={`${mood?.label} · ${entry.entryDate}`}><span>{mood?.emoji}</span><small>{new Date(`${entry.entryDate}T12:00:00`).toLocaleDateString("en-US", { weekday: "narrow" })}</small></div>; })}</div>
          {!entries.some((entry) => entry.mood) && <p className="muted-copy">Choose a mood when you write, and your emotional rhythm will appear here.</p>}
        </Card>
      </aside>
    </div>
    <Modal open={clearOpen} onClose={() => setClearOpen(false)} title="Start a fresh conversation?" description="This clears the visible conversation history. Your journal entries stay exactly as they are."><div className="modal-actions"><Button variant="secondary" onClick={() => setClearOpen(false)}>Keep conversation</Button><Button variant="danger" onClick={async () => { await clearMessages(); setClearOpen(false); }}><Trash2 size={15} /> Clear conversation</Button></div></Modal>
  </div>;
}

export function SageMiniPrompt() {
  return <Card><BookOpen size={18} /><span>Sage is ready when you are.</span><Check size={16} /></Card>;
}