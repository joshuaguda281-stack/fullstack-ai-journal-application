import { stripHtml } from "@/lib/utils";

export const dynamic = "force-dynamic";

function isAllowedBookUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "gutenberg.org" || url.hostname.endsWith(".gutenberg.org"));
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url") || "";
  if (!isAllowedBookUrl(url)) {
    return Response.json({ error: "Only Project Gutenberg books can be opened in the reader." }, { status: 400 });
  }
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Memora Journal/1.0 (personal reading app)" },
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw new Error("Book unavailable");
    const finalUrl = response.url || url;
    if (!isAllowedBookUrl(finalUrl)) throw new Error("Unexpected book source");
    const raw = await response.text();
    const isHtml = /text\/html/i.test(response.headers.get("content-type") || "") || /<html[\s>]/i.test(raw.slice(0, 1000));
    const text = isHtml
      ? stripHtml(
          raw
            .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, " ")
            .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, " ")
            .replace(/<br\s*\/?>/gi, "\n")
            .replace(/<\/(?:p|div|section|chapter|h[1-6]|li|blockquote)>/gi, "\n\n")
        )
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
          .join("\n\n")
      : raw.replace(/\r\n/g, "\n");
    return Response.json({
      text: text.slice(0, 5000000),
      sourceUrl: `https://www.gutenberg.org/ebooks/${new URL(url).pathname.match(/\/(\d+)(?:\D|$)/)?.[1] || ""}`,
      format: isHtml ? "html" : "text",
    });
  } catch {
    return Response.json({ error: "This edition could not be loaded. Try opening the original book page." }, { status: 502 });
  }
}