import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiMessages, entries } from "@/db/schema";
import { getDailyPrompt } from "@/lib/utils";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };

function localReply(message: string, action: string, context: string) {
  const clean = message.trim();
  if (action === "title") {
    const words = clean.replace(/\s+/g, " ").split(" ").slice(0, 7).join(" ");
    return words ? words.charAt(0).toUpperCase() + words.slice(1).replace(/[.!?]+$/, "") : "A moment worth remembering";
  }
  if (action === "prompt") return getDailyPrompt();
  if (action === "enhance") {
    return clean
      .replace(/\s+/g, " ")
      .replace(/\bi\b/g, "I")
      .replace(/(^|[.!?]\s+)([a-z])/g, (_, start, letter) => `${start}${letter.toUpperCase()}`);
  }
  if (action === "reflect") {
    return `There is something honest in what you wrote. ${clean.length > 100 ? "You moved from describing the moment into noticing how it affected you, which is a meaningful place to begin." : "Even a few words can be a doorway into understanding yourself."}\n\nTry asking yourself: what do I need a little more of right now? You do not have to solve the whole feeling—simply naming it is enough for today.`;
  }

  const lower = clean.toLowerCase();
  const theme = lower.includes("exam") || lower.includes("study") || lower.includes("class")
    ? "learning and pressure"
    : lower.includes("friend") || lower.includes("family") || lower.includes("relationship")
      ? "connection"
      : lower.includes("tired") || lower.includes("sleep") || lower.includes("rest")
        ? "rest and energy"
        : lower.includes("anxious") || lower.includes("stress") || lower.includes("overwhelmed")
          ? "stress and uncertainty"
          : "what matters to you";
  const contextNote = context
    ? " I can also see threads from your recent pages, so we can look for patterns without judging them."
    : " As you write more pages, I can help you notice patterns across them.";
  return `It sounds like ${theme} is close to the surface for you. ${contextNote}\n\nLet’s make this feel a little less tangled: what is one fact about the situation, what is the story your mind is telling, and what is one kind thing you could do next? We can take it one sentence at a time.`;
}

async function callAI(system: string, user: string) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.7,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const body = await request.json();
    const action = String(body.action || "chat");
    const message = String(body.message || body.text || "").slice(0, 20000);
    if (!message && action !== "prompt") {
      return Response.json({ error: "Write something first." }, { status: 400 });
    }

    const recent = await db.select().from(entries).where(eq(entries.userId, user.id)).orderBy(desc(entries.entryDate)).limit(6);
    const context = recent.map((entry) => `${entry.entryDate} (${entry.mood || "no mood"}): ${entry.plainText.slice(0, 800)}`).join("\n\n");
    const system = `You are Sage, the warm, emotionally intelligent AI companion inside Memora, a private journal. Be concise, thoughtful, and specific. Never diagnose, moralize, or claim to be human. Encourage professional help for serious safety concerns. Use the user's recent journal context only when relevant. Recent entries:\n${context || "No entries yet."}`;
    const instructions: Record<string, string> = {
      chat: `Respond to the user's message in 2-4 short paragraphs at most. Ask at most one gentle question. User message: ${message}`,
      reflect: `Offer a compassionate reflection on this journal entry. Include one observed theme and one gentle question. Do not rewrite it. Entry:\n${message}`,
      enhance: `Improve the grammar, clarity, and flow of this journal entry while preserving its voice and meaning. Return only the polished entry as plain text, with paragraphs separated by blank lines. Entry:\n${message}`,
      title: `Suggest one short, evocative journal title (maximum 7 words). Return only the title. Entry:\n${message}`,
      prompt: "Create one original, gentle daily journaling prompt. Return only the prompt.",
    };

    const result = await callAI(system, instructions[action] || instructions.chat);
    const reply = result || localReply(message, action, context);

    if (action === "chat") {
      await db.insert(aiMessages).values([
        { userId: user.id, role: "user", content: message },
        { userId: user.id, role: "assistant", content: reply },
      ]);
    }

    return Response.json({ reply, provider: result ? "openai" : "local", action });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Sage is unavailable right now. Your writing is still safe." }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  await db.delete(aiMessages).where(eq(aiMessages.userId, user.id));
  return Response.json({ ok: true });
}