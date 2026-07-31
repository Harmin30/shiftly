"use server";

import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema/users";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { UserPreferences } from "@/lib/store/types";
import { normalizeDepartments } from "@/lib/store/types";

/**
 * Fetch doctor preferences from Neon PostgreSQL
 */
export async function getPreferencesAction(): Promise<{ success: boolean; data?: Partial<UserPreferences>; error?: string }> {
  try {
    const records = await db.select().from(users).limit(1);
    if (records.length === 0) {
      return { success: true };
    }

    const user = records[0];
    const dept = user.department || "";
    const depts = normalizeDepartments(dept ? [dept] : []);

    return {
      success: true,
      data: {
        userName: user.name || "",
        userEmail: user.email || "",
        role: user.role || "",
        preferredHospital: user.preferredHospital || "",
        departments: depts,
        primaryDepartmentId: depts.find((d) => d.isPrimary)?.id,
      },
    };
  } catch (err) {
    console.error("Failed to fetch user preferences from Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/**
 * Save doctor preferences in Neon PostgreSQL
 */
export async function savePreferencesAction(prefs: UserPreferences): Promise<{ success: boolean; error?: string }> {
  try {
    const existing = await db.select().from(users).limit(1);
    const normalizedDepts = normalizeDepartments(prefs.departments);
    const primaryDept = normalizedDepts.find((d) => d.isPrimary)?.name || normalizedDepts[0]?.name || "";

    if (existing.length > 0) {
      await db
        .update(users)
        .set({
          name: prefs.userName,
          email: prefs.userEmail || "doctor@shiftly.dev",
          role: prefs.role,
          preferredHospital: prefs.preferredHospital,
          department: primaryDept,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing[0].id));
    } else {
      await db.insert(users).values({
        name: prefs.userName,
        email: prefs.userEmail || "doctor@shiftly.dev",
        role: prefs.role,
        preferredHospital: prefs.preferredHospital,
        department: primaryDept,
      });
    }

    revalidatePath("/settings");
    revalidatePath("/profile");
    revalidatePath("/");

    return { success: true };
  } catch (err) {
    console.error("Failed to save user preferences to Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
