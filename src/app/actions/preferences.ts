"use server";

import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema/users";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { UserPreferences, DepartmentItem } from "@/lib/store/types";
import { normalizeDepartments } from "@/lib/store/types";
import { getOrCreateAuthUser } from "@/lib/services/user-service";

/**
 * Server action to fetch doctor preferences from Neon PostgreSQL
 * strictly scoped to the authenticated user's session.
 */
export async function getPreferencesAction(): Promise<{ success: boolean; data?: Partial<UserPreferences>; error?: string }> {
  try {
    const user = await getOrCreateAuthUser();
    if (!user) {
      return { success: true };
    }

    const deptRaw = user.department || "";
    let depts: DepartmentItem[] = [];
    if (deptRaw) {
      try {
        const parsed = JSON.parse(deptRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          depts = normalizeDepartments(parsed);
        } else {
          depts = normalizeDepartments([deptRaw]);
        }
      } catch {
        depts = normalizeDepartments([deptRaw]);
      }
    } else {
      depts = normalizeDepartments([]);
    }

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
 * Server action to save doctor preferences in Neon PostgreSQL
 * strictly scoped to the authenticated user's session.
 */
export async function savePreferencesAction(prefs: UserPreferences): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getOrCreateAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const normalizedDepts = normalizeDepartments(prefs.departments);
    const departmentValue = JSON.stringify(normalizedDepts);

    await db
      .update(users)
      .set({
        name: prefs.userName,
        role: prefs.role,
        preferredHospital: prefs.preferredHospital,
        department: departmentValue,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    try {
      revalidatePath("/settings");
      revalidatePath("/profile");
      revalidatePath("/");
    } catch {
      // Ignore static generation store error in non-HTTP contexts
    }

    return { success: true };
  } catch (err) {
    console.error("Failed to save user preferences to Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
