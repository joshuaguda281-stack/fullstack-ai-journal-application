"use client";

import { ArrowRight, BookHeart, CalendarDays, Check, ChevronRight, Clock3, Feather, Flame, LibraryBig, PenLine, Quote, Sparkles, Target } from "lucide-react";
import { useMemora } from "./context";
import { Badge, Button, Card, EmptyState, ProgressRing } from "./ui";
import { cn, dateKey, excerpt, getDailyPrompt, getWeekDays, MOODS, prettyDate, SUBJECT_COLORS } from "@/lib/utils";

export function Dashboard() {
  const { entries, subjects, events, books, settings, streak, openEntry, openNewEntry, setView } = useMemora();
  const today = dateKey();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const todayEntry = entries.find((entry) => entry.entryDate === today);
  const recentEntries = entries.slice(0, 3);
  const week = getWeekDays();
  const weekKeys = week.map(dateKey);
  const weekWords = entries.filter((entry) => weekKeys.includes(entry.entryDate)).reduce((sum, entry) => sum + entry.wordCount, 0);
  const monthEntries = entries.filter((entry) => entry.entryDate.slice(0, 7) === today.slice(0, 7)).length;
  const dailyWords = entries.filter((entry) => entry.entryDate === today).reduce((sum, entry) => sum + entry.wordCount, 0);
  const goalProgress = Math.min(100, Math.round((dailyWords / settings.dailyWordGoal) * 100));
  const todayDay = (new Date().getDay() + 6) % 7;
  const todaysClasses = subjects.filter((subject) => subject.dayOfWeek === todayDay).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const upcomingEvents = events.filter((event) => event.eventDate >= today).sort((a, b) => `${a.eventDate}${a.startTime}`.localeCompare(`${b.eventDate}${b.startTime}`)).slice(0, 3);
  const maxWords = Math.max(1, ...week.map((day) => entries.filter((entry) => entry.entryDate === dateKey(day)).reduce((sum, entry) => sum + entry.wordCount, 0)));

  return <div className="view-stack">
    <header className="page-header">
      <div><p className="eyebrow">{prettyDate(today)}</p><h1>{greeting}, {settings.displayName}.</h1><p className="page-subtitle">A quiet place for your thoughts, plans, and discoveries.</p></div>
      <Button onClick={() => todayEntry ? openEntry(todayEntry.id) : openNewEntry(today)}><PenLine size={17} /> {todayEntry ? "Continue today’s page" : "Write today’s page"}</Button>
    </header>

    <section className="welcome-grid">
      <Card className="prompt-card">
        <div className="prompt-card-top"><span className="prompt-kicker"><Sparkles size={15} /> A prompt for you</span><span className="prompt-date">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date())}</span></div>
        <h2>{getDailyPrompt(today)}</h2>
        <p>There’s no right way to begin. A single honest sentence is enough.</p>
        <div className="prompt-actions"><Button onClick={() => openNewEntry(today)} variant="light">Start writing <ArrowRight size={16} /></Button><button className="text-link light-link" onClick={() => setView("companion")}>Talk it through with Sage</button></div>
        <Feather className="prompt-watermark" strokeWidth={1} />
      </Card>

      <Card className="streak-card">
        <div className="streak-heading"><div className="flame-wrap"><Flame size={25} fill="currentColor" /></div><Badge className="warm-badge">Personal best {streak.longest}</Badge></div>
        <div className="streak-number">{streak.current}<span>day{streak.current === 1 ? "" : "s"}</span></div>
        <h3>Your writing streak</h3>
        <p>{streak.current ? "You’re building a beautiful ritual. Keep showing up for yourself." : "Write today to begin a new streak. Small moments count."}</p>
        <div className="week-dots">{week.map((day, index) => {
          const key = dateKey(day);
          const wrote = entries.some((entry) => entry.entryDate === key);
          return <div className="week-dot-item" key={key}><span className={cn("week-dot", wrote && "week-dot-active", key === today && "week-dot-today")}>{wrote && <Check size={12} />}</span><small>{["M", "T", "W", "T", "F", "S", "S"][index]}</small></div>;
        })}</div>
      </Card>
    </section>

    <section className="metric-grid">
      <Card className="metric-card"><div className="metric-icon sage"><BookHeart size={20} /></div><div><strong>{monthEntries}</strong><span>pages this month</span></div></Card>
      <Card className="metric-card"><div className="metric-icon gold"><Target size={20} /></div><div><strong>{weekWords.toLocaleString()}</strong><span>words this week</span></div></Card>
      <Card className="metric-card progress-card"><ProgressRing value={goalProgress} size={52} /><div><strong>{dailyWords}<small> / {settings.dailyWordGoal}</small></strong><span>today’s word goal</span></div></Card>
      <Card className="metric-card"><div className="metric-icon lavender"><LibraryBig size={20} /></div><div><strong>{books.length}</strong><span>books in library</span></div></Card>
    </section>

    <div className="dashboard-grid">
      <div className="dashboard-main">
        <Card className="rhythm-card">
          <div className="card-heading"><div><p className="eyebrow">Your rhythm</p><h3>This week in words</h3></div><button className="text-link" onClick={() => setView("calendar")}>Open calendar <ChevronRight size={15} /></button></div>
          <div className="bar-chart">{week.map((day, index) => {
            const words = entries.filter((entry) => entry.entryDate === dateKey(day)).reduce((sum, entry) => sum + entry.wordCount, 0);
            return <div className="bar-column" key={dateKey(day)}><span className="bar-value">{words || ""}</span><div className="bar-track"><div className={cn("bar-fill", dateKey(day) === today && "bar-fill-today")} style={{ height: `${Math.max(words ? 16 : 3, (words / maxWords) * 100)}%` }} /></div><small>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</small></div>;
          })}</div>
        </Card>

        <Card>
          <div className="card-heading"><div><p className="eyebrow">Your story</p><h3>Recent pages</h3></div><button className="text-link" onClick={() => setView("journal")}>View all <ChevronRight size={15} /></button></div>
          {recentEntries.length ? <div className="entry-preview-list">{recentEntries.map((entry) => {
            const mood = MOODS.find((item) => item.id === entry.mood);
            return <button className="entry-preview" key={entry.id} onClick={() => openEntry(entry.id)}>
              <span className="entry-mood">{mood?.emoji || "📝"}</span>
              <span className="entry-preview-copy"><strong>{entry.title || "Untitled page"}</strong><span>{excerpt(entry.plainText, 90) || "A page waiting for your words…"}</span><small>{prettyDate(entry.entryDate, { weekday: "short", month: "short", day: "numeric" })} · {entry.wordCount} words</small></span>
              <ChevronRight size={17} />
            </button>;
          })}</div> : <EmptyState icon={<BookHeart size={25} />} title="Your story starts here" description="Your recent pages will appear here after you write your first entry." action={<Button size="sm" onClick={() => openNewEntry(today)}>Write a page</Button>} />}
        </Card>
      </div>

      <aside className="dashboard-side">
        <Card>
          <div className="card-heading"><div><p className="eyebrow">On the agenda</p><h3>Today’s classes</h3></div><button className="text-link" onClick={() => setView("timetable")}><CalendarDays size={16} /></button></div>
          {todaysClasses.length ? <div className="agenda-list">{todaysClasses.map((subject) => {
            const color = SUBJECT_COLORS[subject.color] || SUBJECT_COLORS.sage;
            return <div className="agenda-item" key={subject.id} style={{ borderLeftColor: color.dot }}><span className="agenda-time">{subject.startTime}</span><div><strong>{subject.name}</strong><small>{subject.room || subject.code || "No room set"} · until {subject.endTime}</small></div></div>;
          })}</div> : <div className="mini-empty"><Clock3 size={23} /><p>No classes scheduled today.</p><button className="text-link" onClick={() => setView("timetable")}>Plan your week</button></div>}
        </Card>

        <Card>
          <div className="card-heading"><div><p className="eyebrow">Coming up</p><h3>Little things ahead</h3></div><button className="text-link" onClick={() => setView("calendar")}><CalendarDays size={16} /></button></div>
          {upcomingEvents.length ? <div className="upcoming-list">{upcomingEvents.map((event) => <div className="upcoming-item" key={event.id}><span className="upcoming-date"><strong>{new Intl.DateTimeFormat("en-US", { day: "numeric" }).format(new Date(`${event.eventDate}T12:00:00`))}</strong><small>{new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(`${event.eventDate}T12:00:00`))}</small></span><div><strong>{event.title}</strong><small>{event.eventDate === today ? "Today" : prettyDate(event.eventDate, { weekday: "short", month: "short", day: "numeric" })}{event.startTime && ` · ${event.startTime}`}</small></div></div>)}</div> : <div className="mini-empty"><CalendarDays size={23} /><p>Nothing planned yet.</p><button className="text-link" onClick={() => setView("calendar")}>Add an event</button></div>}
        </Card>

        <Card className="quote-card"><Quote size={22} /><p>“Almost everything will work again if you unplug it for a few minutes, including you.”</p><span>— Anne Lamott</span></Card>
      </aside>
    </div>
  </div>;
}