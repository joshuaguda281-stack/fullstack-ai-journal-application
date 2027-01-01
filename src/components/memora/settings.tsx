"use client";

import { useEffect, useState } from "react";
import { BookMarked, Brain, Check, Cpu, Database, Download, Feather, Heart, Keyboard, LockKeyhole, LogOut, Map, Save, Settings2, ShieldCheck, Sparkles, Target } from "lucide-react";
import { useMemora } from "./context";
import { Badge, Button, Card, Field, Input } from "./ui";

export function Settings() {
  const { user, signOut, settings, updateSetting, entries, subjects, events, books, places, toast } = useMemora();
  const [name, setName] = useState(settings.displayName);
  const [goal, setGoal] = useState(settings.dailyWordGoal);
  const [engine, setEngine] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "A calm and grateful moment of reflection." }) })
      .then((response) => response.json())
      .then((data) => setEngine(data.engine))
      .catch(() => setEngine("Unavailable"));
  }, []);

  async function saveProfile() {
    setSaving(true);
    await updateSetting("displayName", name.trim() || "Friend");
    await updateSetting("dailyWordGoal", Math.max(25, Math.min(5000, Number(goal) || 250)));
    setSaving(false);
    toast("Your preferences have been saved");
  }

  function exportData() {
    const data = { exportedAt: new Date().toISOString(), entries, subjects, events, books, places, settings };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `memora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast("Your Memora backup has been downloaded");
  }

  const totalWords = entries.reduce((sum, entry) => sum + entry.wordCount, 0);

  return <div className="view-stack settings-view">
    <header className="page-header"><div><p className="eyebrow">Make this space yours</p><h1>Settings</h1><p className="page-subtitle">Preferences, privacy, and the little details behind Memora.</p></div></header>

    <div className="settings-grid">
      <div className="settings-main">
        <Card>
          <div className="settings-section-heading"><span className="settings-icon"><LockKeyhole size={20} /></span><div><h2>Account (optional)</h2><p>{!user || user.isGuest ? "Explore freely first. Sign in or create an account anytime to keep your journal across sessions." : `Signed in as ${user.email}.`}</p></div></div>
          {!user || user.isGuest ? <div className="header-actions">
            <Button onClick={() => window.dispatchEvent(new CustomEvent("memora-open-account", { detail: { mode: "register" } }))}>Create account</Button>
            <Button variant="secondary" onClick={() => window.dispatchEvent(new CustomEvent("memora-open-account", { detail: { mode: "login" } }))}>Sign in</Button>
          </div> : <Button variant="secondary" onClick={() => { void signOut().catch(() => toast("Could not sign out. Please try again.", "error")); }}><LogOut size={16} /> Sign out</Button>}
        </Card>

        <Card>
          <div className="settings-section-heading"><span className="settings-icon"><Heart size={20} /></span><div><h2>Your writing space</h2><p>How Memora greets you and supports your ritual.</p></div></div>
          <div className="form-grid"><Field label="What should we call you?"><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={50} /></Field><Field label="Daily word goal" hint="Between 25 and 5,000 words"><Input type="number" min={25} max={5000} value={goal} onChange={(event) => setGoal(Number(event.target.value))} /></Field></div>
          <div className="settings-save"><Button onClick={saveProfile} disabled={saving}><Save size={16} /> {saving ? "Saving…" : "Save preferences"}</Button></div>
        </Card>

        <Card>
          <div className="settings-section-heading"><span className="settings-icon lavender"><Sparkles size={20} /></span><div><h2>AI companion</h2><p>Choose how Sage shows up in your space.</p></div></div>
          <label className="setting-toggle-row"><span><strong>Enable Sage</strong><small>Allow reflective conversations, writing prompts, and gentle page polishing.</small></span><input type="checkbox" className="toggle" checked={settings.aiEnabled} onChange={(event) => { void updateSetting("aiEnabled", event.target.checked); toast(event.target.checked ? "Sage is now enabled" : "Sage has been paused"); }} /></label>
          <div className="setting-note"><ShieldCheck size={17} /><p>When an OpenAI key is configured on the server, requests are proxied through a private API route. Without a key, Memora uses its built-in supportive response engine.</p></div>
        </Card>

        <Card>
          <div className="settings-section-heading"><span className="settings-icon gold"><Database size={20} /></span><div><h2>Your data belongs to you</h2><p>Download a portable copy of everything in your space.</p></div></div>
          <div className="backup-stats"><span><strong>{entries.length}</strong> journal pages</span><span><strong>{totalWords.toLocaleString()}</strong> words</span><span><strong>{subjects.length + events.length}</strong> plans</span><span><strong>{books.length + places.length}</strong> saved items</span></div>
          <Button variant="secondary" onClick={exportData}><Download size={16} /> Download JSON backup</Button>
        </Card>
      </div>

      <aside className="settings-side">
        <Card className="engine-card"><div className="engine-top"><span><Cpu size={25} /></span><Badge className="engine-badge"><Check size={11} /> Connected</Badge></div><h2>C++ insight engine</h2><p>Memora’s native C++17 module measures writing rhythm, sentiment signals, reading time, and recurring themes.</p><div className="engine-status"><span>Runtime</span><strong>{engine || "Checking…"}</strong></div><div className="engine-status"><span>Architecture</span><strong>Native process</strong></div><div className="engine-status"><span>Privacy</span><strong>On-device</strong></div></Card>
        <Card><div className="settings-section-heading compact"><span className="settings-icon sage"><Keyboard size={20} /></span><div><h2>Quick keys</h2></div></div><div className="shortcut-list"><span><kbd>⌘ / Ctrl</kbd> + <kbd>S</kbd> Save page</span><span><kbd>Enter</kbd> Send a Sage message</span><span><kbd>Shift</kbd> + <kbd>Enter</kbd> New chat line</span><span><kbd>Esc</kbd> Close a dialog</span></div></Card>
        <Card className="about-card"><Feather size={24} /><h2>A quieter kind of app</h2><p>No feeds, no likes, no pressure. Just a thoughtful place for your inner life and the things you want to learn.</p><span>Memora · Journal, plan, read, reflect</span></Card>
      </aside>
    </div>
  </div>;
}

export const settingsIcons = { BookMarked, Brain, LockKeyhole, Map, Settings2, Target };