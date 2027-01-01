import { and, desc, eq, like } from "drizzle-orm";
import { db } from "@/db";
import { aiMessages, appSettings, entries, events, places, savedBooks, subjects } from "@/db/schema";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const settingsPrefix = `${user.id}:`;
    const [entryRows, subjectRows, eventRows, bookRows, placeRows, settingsRows, messageRows] = await Promise.all([
      db.select().from(entries).where(eq(entries.userId, user.id)).orderBy(desc(entries.entryDate), desc(entries.updatedAt)),
      db.select().from(subjects).where(eq(subjects.userId, user.id)),
      db.select().from(events).where(eq(events.userId, user.id)),
      db.select().from(savedBooks).where(eq(savedBooks.userId, user.id)).orderBy(desc(savedBooks.updatedAt)),
      db.select().from(places).where(eq(places.userId, user.id)).orderBy(desc(places.createdAt)),
      db.select().from(appSettings).where(and(eq(appSettings.userId, user.id), like(appSettings.key, `${settingsPrefix}%`))),
      db.select().from(aiMessages).where(eq(aiMessages.userId, user.id)).orderBy(aiMessages.createdAt),
    ]);

    return Response.json({
      entries: entryRows,
      subjects: subjectRows,
      events: eventRows,
      books: bookRows,
      places: placeRows,
      settings: Object.fromEntries(settingsRows.map((row) => [row.key.slice(settingsPrefix.length), row.value])),
      messages: messageRows,
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not load your space." }, { status: 500 });
  }
}