import type { Entry } from "@/db/schema";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDate(value: string) {
  return new Date(`${value}T12:00:00`);
}

export function prettyDate(value: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...options,
  }).format(parseDate(value));
}

export function stripHtml(html: string) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string) {
  const words = text.trim().match(/[\p{L}\p{N}’'-]+/gu);
  return words?.length ?? 0;
}

export function excerpt(text: string, length = 130) {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trim()}…`;
}

export function calculateStreak(entries: Array<Pick<Entry, "entryDate">>) {
  const days = new Set(entries.map((entry) => entry.entryDate));
  if (!days.size) return { current: 0, longest: 0 };

  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);

  let current = 0;
  while (days.has(dateKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const sorted = [...days].sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const previous = parseDate(sorted[i - 1]);
    const next = parseDate(sorted[i]);
    const difference = Math.round((next.getTime() - previous.getTime()) / 86400000);
    run = difference === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  return { current, longest };
}

export function getWeekDays(reference = new Date()) {
  const start = new Date(reference);
  start.setHours(12, 0, 0, 0);
  const day = start.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const value = new Date(start);
    value.setDate(start.getDate() + index);
    return value;
  });
}

export function getMonthDays(year: number, month: number) {
  const first = new Date(year, month, 1, 12);
  const offset = first.getDay() === 0 ? 6 : first.getDay() - 1;
  const start = new Date(year, month, 1 - offset, 12);
  return Array.from({ length: 42 }, (_, index) => {
    const value = new Date(start);
    value.setDate(start.getDate() + index);
    return value;
  });
}

export const MOODS = [
  { id: "joyful", label: "Joyful", emoji: "😊", color: "#E9A23B" },
  { id: "calm", label: "Calm", emoji: "😌", color: "#6C9A8B" },
  { id: "grateful", label: "Grateful", emoji: "🥰", color: "#D77D72" },
  { id: "neutral", label: "Okay", emoji: "😐", color: "#9297A3" },
  { id: "tired", label: "Tired", emoji: "😴", color: "#8D80B6" },
  { id: "anxious", label: "Anxious", emoji: "😟", color: "#C7854C" },
  { id: "sad", label: "Low", emoji: "😔", color: "#6687B2" },
] as const;

export const DAILY_PROMPTS = [
  "What is something small that made today feel meaningful?",
  "What are you carrying right now that you could gently set down?",
  "Describe a moment today when you felt most like yourself.",
  "What would you like to remember about this ordinary day?",
  "What is one thing you learned about yourself recently?",
  "If today had a title, what would it be and why?",
  "What are three things taking up space in your mind?",
  "What would you say to a friend feeling the way you feel?",
  "What gave you energy today, and what quietly drained it?",
  "What are you looking forward to, however small it may be?",
];

export function getDailyPrompt(value = dateKey()) {
  const seed = [...value].reduce((total, char) => total + char.charCodeAt(0), 0);
  return DAILY_PROMPTS[seed % DAILY_PROMPTS.length];
}

export const SUBJECT_COLORS: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  sage: { bg: "#E5EEE8", text: "#315B4B", border: "#B7CDBE", dot: "#6C9A8B" },
  coral: { bg: "#FBE9E2", text: "#934F3B", border: "#F0C2B4", dot: "#E88A68" },
  lavender: { bg: "#EEE9F6", text: "#655381", border: "#D4C7E4", dot: "#9A82BC" },
  gold: { bg: "#FAF0D9", text: "#856424", border: "#EBD7A7", dot: "#D7A844" },
  blue: { bg: "#E4EEF5", text: "#3F637D", border: "#B9D1DF", dot: "#6A9BB8" },
  rose: { bg: "#F8E6EC", text: "#8C4E67", border: "#E9BDCC", dot: "#C67E9B" },
};