import { auth } from "@/auth";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema/users";
import { eq } from "drizzle-orm";
import type { User } from "@/lib/db/schema/users";

/**
 * Resolves the authenticated user from the server-side Auth.js session
 * and retrieves or creates their record in the Neon PostgreSQL database.
 *
 * Security Guarantee: Never relies on client-supplied user IDs.
 */
export async function getOrCreateAuthUser(): Promise<User | null> {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return null;
    }

    const email = session.user.email;
    const name = session.user.name || "Doctor";

    // Query Neon database strictly by authenticated user's Google email
    const existingUsers = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUsers.length > 0) {
      return existingUsers[0];
    }

    // Insert new user for first-time login
    const [newUser] = await db
      .insert(users)
      .values({
        email,
        name,
        role: "Attending Physician",
        preferredHospital: "General Hospital",
        department: "Emergency Medicine",
      })
      .returning();

    return newUser;
  } catch (err) {
    console.error("Failed to resolve authenticated user from Neon DB:", err);
    return null;
  }
}
