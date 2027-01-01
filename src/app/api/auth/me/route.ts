import { createGuestSession, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = (await getCurrentUser()) || await createGuestSession();
  return Response.json({
    user: {
      id: user.id,
      email: user.role === "guest" ? "" : user.email,
      isAdmin: user.role === "admin",
      isGuest: user.role === "guest",
    },
  });
}
