"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AiMessage, CalendarEvent, Entry, Place, SavedBook, Subject } from "@/db/schema";
import { calculateStreak, dateKey } from "@/lib/utils";

export type View = "today" | "journal" | "calendar" | "timetable" | "library" | "map" | "companion" | "settings";

export type LibraryBook = {
  id: number;
  title: string;
  authors: string[];
  cover: string | null;
  subjects: string[];
  downloadCount: number;
  languages: string[];
  textUrl: string | null;
  htmlUrl: string | null;
  formats?: Record<string, string>;
  sourceUrl?: string;
  externalUrl?: string;
  provider?: string;
  offline?: boolean;
};

type AppSettings = {
  displayName: string;
  dailyWordGoal: number;
  aiEnabled: boolean;
  mapDefault: string;
};

export type AccountUser = { id: number; email: string; isAdmin: boolean; isGuest: boolean };
export type ConversationMessage = Pick<AiMessage, "id" | "role" | "content" | "createdAt">;

type MemoraContextValue = {
  user: AccountUser | null;
  authLoading: boolean;
  authenticate: (mode: "login" | "register", email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  view: View;
  setView: (view: View) => void;
  entries: Entry[];
  subjects: Subject[];
  events: CalendarEvent[];
  books: SavedBook[];
  places: Place[];
  messages: ConversationMessage[];
  settings: AppSettings;
  loading: boolean;
  toast: (message: string, tone?: "success" | "error") => void;
  refresh: () => Promise<void>;
  saveEntry: (entry: Partial<Entry> & { entryDate: string }) => Promise<Entry | null>;
  deleteEntry: (id: number) => Promise<void>;
  toggleFavorite: (entry: Entry) => Promise<void>;
  saveSubject: (subject: Partial<Subject>) => Promise<Subject | null>;
  deleteSubject: (id: number) => Promise<void>;
  saveEvent: (event: Partial<CalendarEvent>) => Promise<CalendarEvent | null>;
  deleteEvent: (id: number) => Promise<void>;
  toggleEvent: (event: CalendarEvent) => Promise<void>;
  saveBook: (book: LibraryBook) => Promise<void>;
  removeBook: (id: number) => Promise<void>;
  updateBook: (book: SavedBook, changes: Partial<SavedBook>) => Promise<void>;
  savePlace: (place: Partial<Place>) => Promise<Place | null>;
  deletePlace: (id: number) => Promise<void>;
  addMessage: (message: ConversationMessage) => void;
  clearMessages: () => Promise<void>;
  updateSetting: (key: keyof AppSettings, value: string | number | boolean) => Promise<void>;
  streak: { current: number; longest: number };
  openNewEntry: (date?: string) => void;
  editorRequest: { nonce: number; date: string; entryId?: number } | null;
  openEntry: (id: number) => void;
  consumeEditorRequest: () => void;
};

const MemoraContext = createContext<MemoraContextValue | null>(null);

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const text = await response.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(response.ok ? "Unexpected response from server" : "Server error. Please try again.");
    }
  }
  if (!response.ok) {
    const message = typeof data.error === "string" ? data.error : "Something went wrong";
    throw new Error(message);
  }
  return data as T;
}

export function MemoraProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [view, setViewState] = useState<View>("today");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [books, setBooks] = useState<SavedBook[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ displayName: "Friend", dailyWordGoal: 250, aiEnabled: true, mapDefault: "" });
  const [loading, setLoading] = useState(true);
  const [toastState, setToastState] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [editorRequest, setEditorRequest] = useState<{ nonce: number; date: string; entryId?: number } | null>(null);

  const toast = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToastState({ message, tone });
    window.setTimeout(() => setToastState(null), 3400);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await request<{
        entries: Entry[];
        subjects: Subject[];
        events: CalendarEvent[];
        books: SavedBook[];
        places: Place[];
        messages: AiMessage[];
        settings: Record<string, string>;
      }>("/api/bootstrap");
      setEntries(data.entries);
      setSubjects(data.subjects);
      setEvents(data.events);
      setBooks(data.books);
      setPlaces(data.places);
      setMessages(data.messages);
      setSettings({
        displayName: data.settings.displayName || "Friend",
        dailyWordGoal: Number(data.settings.dailyWordGoal) || 250,
        aiEnabled: data.settings.aiEnabled !== "false",
        mapDefault: data.settings.mapDefault || "",
      });
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not load your space", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    void request<{ user: AccountUser }>("/api/auth/me")
      .then(async (result) => {
        if (!active) return;
        setUser(result.user);
        if (result.user) await refresh();
        else setLoading(false);
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setLoading(false);
          toast("Exploring in preview mode. Connect the database or sign in to save.", "error");
        }
      })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, [refresh, toast]);

  const authenticate = useCallback(async (mode: "login" | "register", email: string, password: string) => {
    const result = await request<{ user: AccountUser }>(`/api/auth/${mode}`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setLoading(true);
    setEntries([]);
    setSubjects([]);
    setEvents([]);
    setBooks([]);
    setPlaces([]);
    setMessages([]);
    setSettings({ displayName: "Friend", dailyWordGoal: 250, aiEnabled: true, mapDefault: "" });
    setUser(result.user);
    await refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    await request("/api/auth/logout", { method: "POST" });
    setEntries([]);
    setSubjects([]);
    setEvents([]);
    setBooks([]);
    setPlaces([]);
    setMessages([]);
    setSettings({ displayName: "Friend", dailyWordGoal: 250, aiEnabled: true, mapDefault: "" });
    setUser(null);
    try {
      const result = await request<{ user: AccountUser }>("/api/auth/me");
      setUser(result.user);
      setLoading(true);
      await refresh();
    } catch {
      setLoading(false);
    }
  }, [refresh]);

  const setView = useCallback((next: View) => {
    setViewState(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const saveEntry = useCallback(async (entry: Partial<Entry> & { entryDate: string }) => {
    try {
      const saved = await request<Entry>("/api/entries", {
        method: entry.id ? "PATCH" : "POST",
        body: JSON.stringify(entry),
      });
      setEntries((current) => entry.id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      toast(entry.id ? "Entry updated" : "Page saved to your journal");
      return saved;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save entry", "error");
      return null;
    }
  }, [toast]);

  const deleteEntry = useCallback(async (id: number) => {
    try {
      await request(`/api/entries?id=${id}`, { method: "DELETE" });
      setEntries((current) => current.filter((entry) => entry.id !== id));
      toast("Entry removed");
    } catch { toast("Could not remove entry", "error"); }
  }, [toast]);

  const toggleFavorite = useCallback(async (entry: Entry) => {
    const saved = await request<Entry>("/api/entries", {
      method: "PATCH",
      body: JSON.stringify({ ...entry, isFavorite: !entry.isFavorite }),
    });
    setEntries((current) => current.map((item) => item.id === saved.id ? saved : item));
  }, []);

  const saveSubject = useCallback(async (subject: Partial<Subject>) => {
    try {
      const saved = await request<Subject>("/api/subjects", {
        method: subject.id ? "PATCH" : "POST",
        body: JSON.stringify(subject),
      });
      setSubjects((current) => subject.id ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved]);
      toast(subject.id ? "Class updated" : "Class added to your timetable");
      return saved;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save class", "error");
      return null;
    }
  }, [toast]);

  const deleteSubject = useCallback(async (id: number) => {
    await request(`/api/subjects?id=${id}`, { method: "DELETE" });
    setSubjects((current) => current.filter((item) => item.id !== id));
    toast("Class removed");
  }, [toast]);

  const saveEvent = useCallback(async (event: Partial<CalendarEvent>) => {
    try {
      const saved = await request<CalendarEvent>("/api/events", {
        method: event.id ? "PATCH" : "POST",
        body: JSON.stringify(event),
      });
      setEvents((current) => event.id ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved]);
      toast(event.id ? "Event updated" : "Event added to your calendar");
      return saved;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save event", "error");
      return null;
    }
  }, [toast]);

  const deleteEvent = useCallback(async (id: number) => {
    await request(`/api/events?id=${id}`, { method: "DELETE" });
    setEvents((current) => current.filter((item) => item.id !== id));
    toast("Event removed");
  }, [toast]);

  const toggleEvent = useCallback(async (event: CalendarEvent) => {
    const saved = await request<CalendarEvent>("/api/events", {
      method: "PATCH",
      body: JSON.stringify({ id: event.id, completed: !event.completed }),
    });
    setEvents((current) => current.map((item) => item.id === saved.id ? saved : item));
  }, []);

  const saveBook = useCallback(async (book: LibraryBook) => {
    try {
      const saved = await request<SavedBook>("/api/books", { method: "POST", body: JSON.stringify(book) });
      setBooks((current) => [saved, ...current.filter((item) => item.gutenbergId !== saved.gutenbergId)]);
      toast("Book added to your library");
    } catch { toast("Could not save this book", "error"); }
  }, [toast]);

  const removeBook = useCallback(async (id: number) => {
    await request(`/api/books?id=${id}`, { method: "DELETE" });
    setBooks((current) => current.filter((book) => book.id !== id));
    toast("Book removed from your library");
  }, [toast]);

  const updateBook = useCallback(async (book: SavedBook, changes: Partial<SavedBook>) => {
    const saved = await request<SavedBook>("/api/books", {
      method: "PATCH",
      body: JSON.stringify({ id: book.id, ...changes }),
    });
    setBooks((current) => current.map((item) => item.id === saved.id ? saved : item));
  }, []);

  const savePlace = useCallback(async (place: Partial<Place>) => {
    try {
      const saved = await request<Place>("/api/places", { method: "POST", body: JSON.stringify(place) });
      setPlaces((current) => [saved, ...current]);
      toast("Place pinned to your memory map");
      return saved;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save place", "error");
      return null;
    }
  }, [toast]);

  const deletePlace = useCallback(async (id: number) => {
    await request(`/api/places?id=${id}`, { method: "DELETE" });
    setPlaces((current) => current.filter((place) => place.id !== id));
    toast("Place removed");
  }, [toast]);

  const addMessage = useCallback((message: ConversationMessage) => setMessages((current) => [...current, message]), []);
  const clearMessages = useCallback(async () => {
    await request("/api/ai", { method: "DELETE" });
    setMessages([]);
    toast("Conversation cleared");
  }, [toast]);

  const updateSetting = useCallback(async (key: keyof AppSettings, value: string | number | boolean) => {
    setSettings((current) => ({ ...current, [key]: value }));
    await request("/api/settings", { method: "PATCH", body: JSON.stringify({ key, value: String(value) }) });
  }, []);

  const openNewEntry = useCallback((date?: string) => {
    setEditorRequest({ nonce: Date.now(), date: date || new Date().toLocaleDateString("en-CA"), entryId: undefined });
    setViewState("journal");
  }, []);

  const openEntry = useCallback((id: number) => {
    setEditorRequest({ nonce: Date.now(), date: "", entryId: id });
    setViewState("journal");
  }, []);

  const consumeEditorRequest = useCallback(() => setEditorRequest(null), []);

  const streak = useMemo(() => calculateStreak(entries), [entries]);

  const value = useMemo<MemoraContextValue>(() => ({
    user, authLoading, authenticate, signOut,
    view, setView, entries, subjects, events, books, places, messages, settings, loading, toast,
    refresh, saveEntry, deleteEntry, toggleFavorite, saveSubject, deleteSubject, saveEvent,
    deleteEvent, toggleEvent, saveBook, removeBook, updateBook, savePlace, deletePlace,
    addMessage, clearMessages, updateSetting, streak, openNewEntry, editorRequest, openEntry,
    consumeEditorRequest,
  }), [user, authLoading, authenticate, signOut, view, setView, entries, subjects, events, books, places, messages, settings, loading, toast,
    refresh, saveEntry, deleteEntry, toggleFavorite, saveSubject, deleteSubject, saveEvent,
    deleteEvent, toggleEvent, saveBook, removeBook, updateBook, savePlace, deletePlace,
    addMessage, clearMessages, updateSetting, streak, openNewEntry, editorRequest, openEntry,
    consumeEditorRequest]);

  return <MemoraContext.Provider value={value}>{children}
    {toastState && <div className={`toast ${toastState.tone === "error" ? "toast-error" : ""}`} role="status">{toastState.message}</div>}
  </MemoraContext.Provider>;
}

export function useMemora() {
  const context = useContext(MemoraContext);
  if (!context) throw new Error("useMemora must be used within MemoraProvider");
  return context;
}