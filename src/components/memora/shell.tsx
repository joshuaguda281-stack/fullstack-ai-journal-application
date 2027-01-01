"use client";

import { useEffect, useState } from "react";
import { BookMarked, CalendarClock, CalendarDays, Feather, Flame, LayoutDashboard, LibraryBig, LogOut, Map, Menu, PenLine, Settings, Sparkles, X } from "lucide-react";
import { useMemora, type View } from "./context";
import { AccountDialog } from "./auth";
import { cn, dateKey, prettyDate } from "@/lib/utils";
import { Dashboard } from "./dashboard";
import { Journal } from "./journal";
import { CalendarView } from "./calendar";
import { Timetable } from "./timetable";
import { Library } from "./library";
import { MemoryMap } from "./map-view";
import { Companion } from "./companion";
import { Settings as SettingsView } from "./settings";

const NAV = [
  { id: "today" as View, label: "Today", icon: LayoutDashboard },
  { id: "journal" as View, label: "Journal", icon: BookMarked },
  { id: "calendar" as View, label: "Calendar", icon: CalendarDays },
  { id: "timetable" as View, label: "Timetable", icon: CalendarClock },
];
const DISCOVER_NAV = [
  { id: "library" as View, label: "Library", icon: LibraryBig },
  { id: "map" as View, label: "Memory map", icon: Map },
  { id: "companion" as View, label: "Sage AI", icon: Sparkles },
];

function Shell() {
  const { view, setView, settings, streak, loading, openNewEntry, user, signOut, toast } = useMemora();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState<"login" | "register">("register");

  useEffect(() => {
    const openSettings = () => setView("settings");
    const openAccountEvent = (event: Event) => {
      const mode = (event as CustomEvent<{ mode?: "login" | "register" }>).detail?.mode === "login" ? "login" : "register";
      setAccountMode(mode);
      setAccountOpen(true);
      setMenuOpen(false);
    };
    window.addEventListener("memora-open-settings", openSettings);
    window.addEventListener("memora-open-account", openAccountEvent);
    return () => {
      window.removeEventListener("memora-open-settings", openSettings);
      window.removeEventListener("memora-open-account", openAccountEvent);
    };
  }, [setView]);

  function navigate(next: View) {
    setView(next);
    setMenuOpen(false);
  }

  function openAccount(mode: "login" | "register") {
    setAccountMode(mode);
    setAccountOpen(true);
    setMenuOpen(false);
  }

  function NavButton({ item }: { item: { id: View; label: string; icon: typeof LayoutDashboard } }) {
    const Icon = item.icon;
    return <button className={cn("nav-item", view === item.id && "active")} onClick={() => navigate(item.id)}><Icon size={19} /><span>{item.label}</span>{item.id === "companion" && <small>AI</small>}</button>;
  }

  const isGuestOrSignedOut = !user || user.isGuest;
  const initials = isGuestOrSignedOut ? "G" : settings.displayName.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase() || "ME";

  return <div className="app-shell">
    <aside className={cn("sidebar", menuOpen && "open")}>
      <div className="sidebar-top"><button className="brand" onClick={() => navigate("today")}><span className="brand-mark"><Feather size={22} /></span><span><strong>Memora</strong><small>Your inner world, organized</small></span></button><button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={21} /></button></div>
      <nav className="sidebar-nav"><p className="nav-label">Your space</p>{NAV.map((item) => <NavButton item={item} key={item.id} />)}<p className="nav-label discover-label">Discover & reflect</p>{DISCOVER_NAV.map((item) => <NavButton item={item} key={item.id} />)}</nav>
      <div className="sidebar-bottom">
        <div className="sidebar-streak"><span className="sidebar-flame"><Flame size={19} fill="currentColor" /></span><div><strong>{streak.current} day streak</strong><small>{streak.current ? "Your ritual is growing" : "Start with one page today"}</small></div></div>
        {isGuestOrSignedOut ? <div className="guest-account-card">
          <strong>Exploring as a guest</strong>
          <small>{user ? "Your work stays private on this device for 30 days. Create an account to keep it with you." : "Take a look around first. Sign in or create an account whenever you are ready to save."}</small>
          <button className="guest-create-button" onClick={() => openAccount("register")}>Create account to save</button>
          <button className="guest-signin-button" onClick={() => openAccount("login")}>Already have an account? Sign in</button>
        </div> : <>
          <button className={cn("profile-button", view === "settings" && "active")} onClick={() => navigate("settings")}><span className="avatar">{initials}</span><span><strong>{settings.displayName}</strong><small>{user?.email}</small></span><Settings size={16} /></button>
          <button className="sign-out-button" onClick={() => { void signOut().catch(() => toast("Could not sign out. Please try again.", "error")); }}><LogOut size={15} /> Sign out</button>
        </>}
      </div>
    </aside>
    {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

    <div className="app-main">
      <header className="mobile-header"><button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={22} /></button><button className="mobile-brand" onClick={() => navigate("today")}><Feather size={19} /> Memora</button><button className="mobile-streak" onClick={() => navigate("today")}><Flame size={16} fill="currentColor" /> {streak.current}</button></header>
      <div className="desktop-utility"><span>{prettyDate(dateKey(), { weekday: "long", month: "long", day: "numeric" })}</span><span className="utility-divider" /><span className="private-label"><i /> {isGuestOrSignedOut ? "Exploring as a guest" : "Your space, your pace"}</span>{isGuestOrSignedOut && <><button className="utility-account" onClick={() => openAccount("login")}>Sign in</button><button className="utility-account" onClick={() => openAccount("register")}>Create account</button></>}<button className="utility-write" onClick={() => openNewEntry(dateKey())}><PenLine size={15} /> New page</button></div>
      <main className="content-area">
        {loading ? <div className="app-loading"><div className="loading-brand"><Feather size={28} /></div><div className="loading-line wide" /><div className="loading-line" /><div className="loading-cards"><div /><div /><div /></div><p>Opening your quiet corner…</p></div> : <>{
          view === "today" ? <Dashboard /> :
          view === "journal" ? <Journal /> :
          view === "calendar" ? <CalendarView /> :
          view === "timetable" ? <Timetable /> :
          view === "library" ? <Library /> :
          view === "map" ? <MemoryMap /> :
          view === "companion" ? <Companion /> :
          <SettingsView />
        }</>}
      </main>
    </div>

    <nav className="mobile-bottom-nav"><button className={cn(view === "today" && "active")} onClick={() => navigate("today")}><LayoutDashboard size={20} /><span>Today</span></button><button className={cn(view === "journal" && "active")} onClick={() => navigate("journal")}><BookMarked size={20} /><span>Journal</span></button><button className="mobile-write" onClick={() => openNewEntry(dateKey())} aria-label="Write new entry"><PenLine size={22} /></button><button className={cn(view === "calendar" && "active")} onClick={() => navigate("calendar")}><CalendarDays size={20} /><span>Calendar</span></button><button className={cn(view === "library" && "active")} onClick={() => navigate("library")}><LibraryBig size={20} /><span>Library</span></button></nav>
    <AccountDialog open={accountOpen} onClose={() => setAccountOpen(false)} initialMode={accountMode} />
  </div>;
}

export function MemoraApp() {
  return <Shell />;
}