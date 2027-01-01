"use client";

import { useMemo, useState } from "react";
import { BookOpen, CalendarPlus, Check, ChevronLeft, ChevronRight, Clock3, GraduationCap, MapPin, PenLine, Plus, Trash2 } from "lucide-react";
import { cn, dateKey, getMonthDays, MOODS, prettyDate, SUBJECT_COLORS } from "@/lib/utils";
import { useMemora } from "./context";
import { Badge, Button, Card, EmptyState, Field, IconButton, Input, Modal, Textarea } from "./ui";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarView() {
  const { entries, events, subjects, openEntry, openNewEntry, saveEvent, deleteEvent, toggleEvent, toast } = useMemora();
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(dateKey());
  const [eventOpen, setEventOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", eventDate: dateKey(), startTime: "", endTime: "", type: "personal" });
  const days = useMemo(() => getMonthDays(cursor.getFullYear(), cursor.getMonth()), [cursor]);
  const selectedEntries = entries.filter((entry) => entry.entryDate === selected);
  const selectedEvents = events.filter((event) => event.eventDate === selected).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const selectedDay = (new Date(`${selected}T12:00:00`).getDay() + 6) % 7;
  const selectedClasses = subjects.filter((subject) => subject.dayOfWeek === selectedDay).sort((a, b) => a.startTime.localeCompare(b.startTime));

  function moveMonth(amount: number) {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + amount, 1, 12));
  }

  function openEvent(date = selected) {
    setForm({ title: "", description: "", eventDate: date, startTime: "", endTime: "", type: "personal" });
    setEventOpen(true);
  }

  async function createEvent() {
    if (!form.title.trim()) { toast("Give your event a name.", "error"); return; }
    const saved = await saveEvent(form);
    if (saved) { setSelected(form.eventDate); setEventOpen(false); }
  }

  return <div className="view-stack">
    <header className="page-header"><div><p className="eyebrow">Your days, connected</p><h1>Calendar</h1><p className="page-subtitle">See your memories, plans, and classes in one place.</p></div><Button onClick={() => openEvent(selected)}><CalendarPlus size={17} /> Add event</Button></header>

    <div className="calendar-layout">
      <Card className="calendar-card">
        <div className="calendar-toolbar">
          <div><h2>{new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(cursor)}</h2><p>{entries.filter((entry) => entry.entryDate.slice(0, 7) === `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`).length} journal pages this month</p></div>
          <div className="calendar-nav"><Button variant="secondary" size="sm" onClick={() => { setCursor(new Date()); setSelected(dateKey()); }}>Today</Button><IconButton label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={18} /></IconButton><IconButton label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={18} /></IconButton></div>
        </div>
        <div className="calendar-weekdays">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">{days.map((day) => {
          const key = dateKey(day);
          const dayEntries = entries.filter((entry) => entry.entryDate === key);
          const dayEvents = events.filter((event) => event.eventDate === key);
          const dayIndex = (day.getDay() + 6) % 7;
          const classCount = subjects.filter((subject) => subject.dayOfWeek === dayIndex).length;
          const outside = day.getMonth() !== cursor.getMonth();
          return <button key={key} className={cn("calendar-day", outside && "outside", key === selected && "selected", key === dateKey() && "today")} onClick={() => setSelected(key)}>
            <span className="calendar-day-number">{day.getDate()}{key === dateKey() && <small>Today</small>}</span>
            <span className="calendar-day-content">
              {dayEntries.slice(0, 1).map((entry) => <span className="calendar-chip entry-chip" key={entry.id}>{MOODS.find((mood) => mood.id === entry.mood)?.emoji || "✎"} {entry.title || "Journal page"}</span>)}
              {dayEvents.slice(0, 2).map((event) => <span className={cn("calendar-chip event-chip", event.completed && "completed")} key={event.id}>{event.startTime && <small>{event.startTime}</small>} {event.title}</span>)}
              {classCount > 0 && <span className="calendar-class-note"><GraduationCap size={10} /> {classCount} class{classCount === 1 ? "" : "es"}</span>}
            </span>
            <span className="calendar-mobile-dots">{dayEntries.length > 0 && <i className="dot-entry" />}{dayEvents.length > 0 && <i className="dot-event" />}{classCount > 0 && <i className="dot-class" />}</span>
          </button>;
        })}</div>
        <div className="calendar-legend"><span><i className="dot-entry" /> Journal</span><span><i className="dot-event" /> Event</span><span><i className="dot-class" /> Classes</span></div>
      </Card>

      <aside className="calendar-sidebar">
        <Card className="selected-date-card">
          <p className="eyebrow">{selected === dateKey() ? "Today" : new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date(`${selected}T12:00:00`))}</p>
          <h2>{prettyDate(selected, { month: "long", day: "numeric", year: "numeric" })}</h2>
          <div className="selected-date-actions"><Button size="sm" onClick={() => openNewEntry(selected)}><PenLine size={14} /> Write</Button><Button size="sm" variant="secondary" onClick={() => openEvent(selected)}><Plus size={14} /> Event</Button></div>
        </Card>

        <Card>
          <div className="card-heading"><div><p className="eyebrow">From your journal</p><h3>{selectedEntries.length ? `${selectedEntries.length} page${selectedEntries.length === 1 ? "" : "s"}` : "No pages yet"}</h3></div><BookOpen size={19} /></div>
          {selectedEntries.length ? <div className="day-entry-list">{selectedEntries.map((entry) => <button key={entry.id} onClick={() => openEntry(entry.id)}><span>{MOODS.find((mood) => mood.id === entry.mood)?.emoji || "📝"}</span><span><strong>{entry.title || "Untitled page"}</strong><small>{entry.wordCount} words · {entry.tags.slice(0, 2).map((tag) => `#${tag}`).join(" ")}</small></span><ChevronRight size={16} /></button>)}</div> : <button className="quiet-add" onClick={() => openNewEntry(selected)}><PenLine size={16} /> Capture this day</button>}
        </Card>

        <Card>
          <div className="card-heading"><div><p className="eyebrow">Plans</p><h3>Events</h3></div><IconButton label="Add event" onClick={() => openEvent(selected)}><Plus size={17} /></IconButton></div>
          {selectedEvents.length ? <div className="event-list">{selectedEvents.map((event) => <div className="event-list-item" key={event.id}><button className={cn("event-check", event.completed && "done")} onClick={() => toggleEvent(event)} aria-label={event.completed ? "Mark incomplete" : "Mark complete"}>{event.completed && <Check size={12} />}</button><div><strong className={event.completed ? "line-through" : ""}>{event.title}</strong><small>{event.startTime || "All day"}{event.endTime && ` – ${event.endTime}`} · {event.type}</small>{event.description && <p>{event.description}</p>}</div><IconButton label="Delete event" onClick={() => deleteEvent(event.id)}><Trash2 size={14} /></IconButton></div>)}</div> : <div className="mini-empty"><CalendarPlus size={22} /><p>No plans for this day.</p></div>}
        </Card>

        {selectedClasses.length > 0 && <Card><div className="card-heading"><div><p className="eyebrow">Timetable</p><h3>{selectedClasses.length} class{selectedClasses.length === 1 ? "" : "es"}</h3></div><GraduationCap size={19} /></div><div className="agenda-list">{selectedClasses.map((subject) => { const color = SUBJECT_COLORS[subject.color] || SUBJECT_COLORS.sage; return <div className="agenda-item" key={subject.id} style={{ borderLeftColor: color.dot }}><span className="agenda-time">{subject.startTime}</span><div><strong>{subject.name}</strong><small>{subject.room || subject.code} · until {subject.endTime}</small></div></div>; })}</div></Card>}
      </aside>
    </div>

    <Modal open={eventOpen} onClose={() => setEventOpen(false)} title="Add something to look forward to" description="A class deadline, a coffee date, or a little time for yourself.">
      <div className="form-grid"><Field label="Event name"><Input autoFocus value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Study group" /></Field><Field label="Date"><Input type="date" value={form.eventDate} onChange={(event) => setForm({ ...form, eventDate: event.target.value })} /></Field><Field label="Starts"><Input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></Field><Field label="Ends"><Input type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} /></Field><Field label="Kind"><select className="input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="personal">Personal</option><option value="study">Study</option><option value="social">Social</option><option value="wellness">Wellness</option><option value="deadline">Deadline</option></select></Field><Field label="Note" hint="Optional"><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Anything you want to remember…" /></Field></div>
      <div className="modal-actions"><Button variant="secondary" onClick={() => setEventOpen(false)}>Cancel</Button><Button onClick={createEvent}><CalendarPlus size={15} /> Add event</Button></div>
    </Modal>
  </div>;
}