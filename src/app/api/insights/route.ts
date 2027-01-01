import { analyzeWithCpp } from "@/lib/cpp";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const { text } = await request.json();
    if (typeof text !== "string" || text.length > 200000) {
      return Response.json({ error: "Please provide valid journal text." }, { status: 400 });
    }
    return Response.json(await analyzeWithCpp(text));
  } catch {
    return Response.json({ error: "The insight engine could not analyze this entry." }, { status: 500 });
  }
}