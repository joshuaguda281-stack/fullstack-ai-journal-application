"use client";

import { useMemo, useState } from "react";
import { BookOpen, Clock3, DoorOpen, Download, GraduationCap, MapPin, Pencil, Plus, Printer, Timer, Trash2, UserRound } from "lucide-react";
import type { Subject } from "@/db/schema";
import { cn, SUBJECT_COLORS } from "@/lib/utils";
import { useMemora } from "./context";
import { Badge, Button, Card, EmptyState, Field, IconButton, Input, Modal } from "./ui";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const emptyForm = { name: "", code: "", dayOfWeek: 0, startTime: "09:00", endTime: "10:00", room: "", teacher: "", color: "sage" };

function minutes(value: string) {
  const [hours, mins] = value.split(":").map(Number);
  return hours * 60 + mins;
}

export function Timetable() {
  const { subjects, saveSubject, deleteSubject, toast } = useMemora();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [mobileDay, setMobileDay] = useState((new Date().getDay() + 6) % 7);
  const today = (new Date().getDay() + 6) % 7;
  const startHour = Math.max(6, Math.min(9, ...subjects.map((subject) => Math.floor(minutes(subject.startTime) / 60))));
  const endHour = Math.min(22, Math.max(18, ...subjects.map((subject) => Math.ceil(minutes(subject.endTime) / 60))));
  const hours = Array.from({ length: endHour - startHour }, (_, index) => startHour + index);
  const totalMinutes = subjects.reduce((sum, subject) => sum + Math.max(0, minutes(subject.endTime) - minutes(subject.startTime)), 0);
  const nextClass = useMemo(() => {
    const now = new Date();
    const currentDay = (now.getDay() + 6) % 7;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    return subjects.filter((subject) => subject.dayOfWeek === currentDay && minutes(subject.endTime) > currentMinutes).sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
  }, [subjects]);

  function openNew(day = mobileDay) {
    setEditing(null);
    setForm({ ...emptyForm, dayOfWeek: day });
    setModalOpen(true);
  }

  function openEdit(subject: Subject) {
    setEditing(subject);
    setForm({ name: subject.name, code: subject.code, dayOfWeek: subject.dayOfWeek, startTime: subject.startTime, endTime: subject.endTime, room: subject.room, teacher: subject.teacher, color: subject.color });
    setModalOpen(true);
  }

  async function submit() {
    if (!form.name.trim()) { toast("Give this subject a name.", "error"); return; }
    if (minutes(form.endTime) <= minutes(form.startTime)) { toast("The class needs to end after it starts.", "error"); return; }
    const saved = await saveSubject({ ...form, id: editing?.id });
    if (saved) setModalOpen(false);
  }

  function exportCalendar() {
    const dayCodes = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Memora//Weekly Timetable//EN", ...subjects.map((subject) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + subject.dayOfWeek);
      const day = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
      return ["BEGIN:VEVENT", `UID:memora-${subject.id}@timetable`, `SUMMARY:${subject.name}`, `DTSTART:${day}T${subject.startTime.replace(":", "")}00`, `DTEND:${day}T${subject.endTime.replace(":", "")}00`, `RRULE:FREQ=WEEKLY;BYDAY=${dayCodes[subject.dayOfWeek]}`, `LOCATION:${subject.room}`, "END:VEVENT"].join("\r\n");
    }), "END:VCALENDAR"];
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "memora-timetable.ics";
    anchor.click();
    URL.revokeObjectURL(url);
    toast("Timetable exported. Open the file to add it to your calendar.");
  }

  return <div className="view-stack">
    <header className="page-header"><div><p className="eyebrow">A week that works for you</p><h1>Timetable</h1><p className="page-subtitle">Shape your classes around the rhythm of your life.</p></div><div className="header-actions"><Button variant="secondary" onClick={() => window.print()}><Printer size={16} /> Print</Button><Button onClick={() => openNew()}><Plus size={17} /> Add subject</Button></div></header>

    <section className="timetable-stats">
      <Card className="schedule-stat"><span className="metric-icon sage"><BookOpen size={20} /></span><div><strong>{subjects.length}</strong><span>classes each week</span></div></Card>
      <Card className="schedule-stat"><span className="metric-icon gold"><Clock3 size={20} /></span><div><strong>{Math.round(totalMinutes / 60 * 10) / 10}h</strong><span>scheduled learning</span></div></Card>
      <Card className="schedule-stat next-class-stat"><span className="metric-icon lavender"><Timer size={20} /></span><div><strong>{nextClass?.startTime || "Free"}</strong><span>{nextClass ? `${nextClass.name} is next` : "Nothing else today"}</span></div></Card>
    </section>

    {subjects.length === 0 ? <Card><EmptyState icon={<GraduationCap size={30} />} title="Design your ideal week" description="Add your subjects, class times, rooms, and teachers. Memora will turn them into a clear weekly timetable." action={<Button onClick={() => openNew()}><Plus size={16} /> Add your first subject</Button>} /></Card> : <>
      <Card className="week-schedule-card">
        <div className="schedule-heading"><div><p className="eyebrow">Weekly view</p><h2>{subjects.length} subjects · {new Set(subjects.map((subject) => subject.name)).size} unique</h2></div><Button variant="ghost" size="sm" onClick={exportCalendar}><Download size={15} /> Export .ics</Button></div>
        <div className="week-schedule-scroll"><div className="week-schedule" style={{ minWidth: 900 }}>
          <div className="schedule-corner">Time</div>
          {DAYS.map((day, index) => <div className={cn("schedule-day-header", index === today && "today")} key={day}><span>{SHORT_DAYS[index]}</span><strong>{subjects.filter((subject) => subject.dayOfWeek === index).length}</strong></div>)}
          <div className="time-gutter" style={{ height: hours.length * 72 }}>{hours.map((hour) => <span key={hour} style={{ height: 72 }}>{String(hour).padStart(2, "0")}:00</span>)}</div>
          {DAYS.map((day, dayIndex) => <div className={cn("schedule-day-column", dayIndex === today && "today")} key={day} style={{ height: hours.length * 72 }}>
            {hours.map((hour) => <span className="schedule-hour-line" key={hour} style={{ top: (hour - startHour) * 72 }} />)}
            {subjects.filter((subject) => subject.dayOfWeek === dayIndex).map((subject) => {
              const top = (minutes(subject.startTime) - startHour * 60) / 60 * 72;
              const height = (minutes(subject.endTime) - minutes(subject.startTime)) / 60 * 72;
              const color = SUBJECT_COLORS[subject.color] || SUBJECT_COLORS.sage;
              return <button key={subject.id} className="schedule-class" onClick={() => openEdit(subject)} style={{ top: top + 4, height: Math.max(38, height - 7), background: color.bg, color: color.text, borderColor: color.border }}><span className="schedule-class-time">{subject.startTime}–{subject.endTime}</span><strong>{subject.name}</strong>{height > 58 && <small>{subject.room || subject.code}</small>}</button>;
            })}
          </div>)}
        </div></div>
      </Card>

      <Card className="mobile-timetable">
        <div className="mobile-day-tabs">{SHORT_DAYS.map((day, index) => <button key={day} className={cn(index === mobileDay && "active", index === today && "today")} onClick={() => setMobileDay(index)}>{day}<small>{subjects.filter((subject) => subject.dayOfWeek === index).length}</small></button>)}</div>
        <div className="mobile-day-heading"><h2>{DAYS[mobileDay]}</h2><Button size="sm" variant="secondary" onClick={() => openNew(mobileDay)}><Plus size={14} /> Add</Button></div>
        <div className="mobile-class-list">{subjects.filter((subject) => subject.dayOfWeek === mobileDay).sort((a, b) => a.startTime.localeCompare(b.startTime)).map((subject) => {
          const color = SUBJECT_COLORS[subject.color] || SUBJECT_COLORS.sage;
          return <button key={subject.id} onClick={() => openEdit(subject)} className="mobile-class-card" style={{ borderLeftColor: color.dot }}><span className="mobile-class-time"><strong>{subject.startTime}</strong><small>{subject.endTime}</small></span><span><strong>{subject.name}</strong><small>{subject.code && `${subject.code} · `}{subject.teacher || "Teacher not set"}</small><span className="mobile-class-meta"><MapPin size={12} />{subject.room || "Room not set"}</span></span><Pencil size={15} /></button>;
        })}{!subjects.some((subject) => subject.dayOfWeek === mobileDay) && <div className="mini-empty"><Clock3 size={24} /><p>No classes on {DAYS[mobileDay]}.</p><button className="text-link" onClick={() => openNew(mobileDay)}>Add a class</button></div>}</div>
      </Card>
    </>}

    <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit your class" : "Add a subject"} description="Build a schedule that leaves room for everything else, too.">
      <div className="form-grid">
        <Field label="Subject name"><Input autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Mathematics" /></Field>
        <Field label="Subject code"><Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="e.g. MTH 201" /></Field>
        <Field label="Day"><select className="input" value={form.dayOfWeek} onChange={(event) => setForm({ ...form, dayOfWeek: Number(event.target.value) })}>{DAYS.map((day, index) => <option value={index} key={day}>{day}</option>)}</select></Field>
        <Field label="Color"><div className="color-options">{Object.entries(SUBJECT_COLORS).map(([name, color]) => <button key={name} className={cn("color-option", form.color === name && "active")} style={{ background: color.dot }} onClick={() => setForm({ ...form, color: name })} aria-label={`${name} color`} />)}</div></Field>
        <Field label="Starts"><Input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></Field>
        <Field label="Ends"><Input type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} /></Field>
        <Field label="Room"><Input value={form.room} onChange={(event) => setForm({ ...form, room: event.target.value })} placeholder="e.g. Room 204" /></Field>
        <Field label="Teacher"><Input value={form.teacher} onChange={(event) => setForm({ ...form, teacher: event.target.value })} placeholder="e.g. Dr. Rivera" /></Field>
      </div>
      <div className="modal-actions space-between">{editing ? <Button variant="danger" onClick={async () => { await deleteSubject(editing.id); setModalOpen(false); }}><Trash2 size={15} /> Remove</Button> : <span />}<div><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={submit}>{editing ? "Save changes" : "Add to timetable"}</Button></div></div>
    </Modal>
  </div>;
}