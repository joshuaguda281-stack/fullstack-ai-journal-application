import { desc } from "drizzle-orm";
import { db } from "@/db";
import { aiMessages, appSettings, entries, events, places, savedBooks, subjects } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [entryRows, subjectRows, eventRows, bookRows, placeRows, settingsRows, messageRows] = await Promise.all([
      db.select().from(entries).orderBy(desc(entries.entryDate), desc(entries.updatedAt)),
      db.select().from(subjects),
      db.select().from(events),
      db.select().from(savedBooks).orderBy(desc(savedBooks.updatedAt)),
      db.select().from(places).orderBy(desc(places.createdAt)),
      db.select().from(appSettings),
      db.select().from(aiMessages).orderBy(aiMessages.createdAt),
    ]);

    return Response.json({
      entries: entryRows,
      subjects: subjectRows,
      events: eventRows,
      books: bookRows,
      places: placeRows,
      settings: Object.fromEntries(settingsRows.map((row) => [row.key, row.value])),
      messages: messageRows,
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not load your space." }, { status: 500 });
  }
}