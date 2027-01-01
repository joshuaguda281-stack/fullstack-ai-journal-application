import { createGuestSession, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = (await getCurrentUser()) || await createGuestSession();
    return Response.json({
      user: {
        id: user.id,
        email: user.role === "guest" ? "" : user.email,
        isAdmin: user.role === "admin",
        isGuest: user.role === "guest",
      },
    });
  } catch (error) {
    console.error("Failed to resolve current user", error);
    return Response.json(
      { error: "Could not connect to the database. Ensure PostgreSQL is running and configured." },
      { status: 503 },
    );
  }
}
