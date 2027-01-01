import { analyzeWithCpp } from "@/lib/cpp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    if (typeof text !== "string" || text.length > 200000) {
      return Response.json({ error: "Please provide valid journal text." }, { status: 400 });
    }
    return Response.json(await analyzeWithCpp(text));
  } catch {
    return Response.json({ error: "The insight engine could not analyze this entry." }, { status: 500 });
  }
}