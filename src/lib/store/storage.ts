import type { WorkJournalData } from "./types";
import { normalizeDepartments } from "./types";

export interface StorageAdapter {
  loadData(): WorkJournalData | null;
  saveData(data: WorkJournalData): void;
  clearData(): void;
}

const STORAGE_KEY = "shiftly_work_journal_v2";

export const DEFAULT_INITIAL_DATA: WorkJournalData = {
  shifts: [],
  leaves: [],
  templates: [],
  preferences: {
    userName: "",
    userEmail: "",
    role: "",
    preferredHospital: "",
    hospitals: [],
    departments: normalizeDepartments(["Emergency Medicine"]),
  },
};

export class LocalStorageAdapter implements StorageAdapter {
  loadData(): WorkJournalData | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as WorkJournalData;

      // Filter out pre-existing demo seed data if previously stored in browser localStorage
      if (parsed.shifts) {
        parsed.shifts = parsed.shifts.filter((s) => !s.id.startsWith("shift-demo-"));
      }
      if (parsed.leaves) {
        parsed.leaves = parsed.leaves.filter((l) => !l.id.startsWith("leave-demo-"));
      }
      if (parsed.templates) {
        parsed.templates = parsed.templates.filter((t) => !t.id.startsWith("tpl-"));
      }

      if (parsed.preferences) {
        parsed.preferences.departments = normalizeDepartments(parsed.preferences.departments);
      }

      return parsed;
    } catch {
      return null;
    }
  }

  saveData(data: WorkJournalData): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to persist WorkJournalData to localStorage:", e);
    }
  }

  clearData(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }
}
