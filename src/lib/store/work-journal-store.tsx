"use client";

import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from "react";
import type {
  WorkJournalData,
  PersonalShift,
  ShiftMood,
  DepartmentSegment,
  LeaveEntry,
  UserPreferences,

  DepartmentItem,
  ShiftStatus,
} from "./types";
import { normalizeDepartments } from "./types";
import { LocalStorageAdapter } from "./storage";

import { calculateHalfwayReminderTime } from "@/lib/services/shift-reminder-service";

import { NotificationEventBus } from "@/lib/pwa/notification-event-bus";
import {
  formatDeterministicDateIso,
  formatDeterministicDateLabel,
  formatDeterministicTime,
} from "@/lib/utils";
import { getShiftsAction, saveShiftAction, deleteShiftAction } from "@/app/actions/shifts";
import { getLeavesAction, saveLeaveAction, deleteLeaveAction } from "@/app/actions/leaves";
import { getPreferencesAction, savePreferencesAction } from "@/app/actions/preferences";


export type SyncState = "idle" | "updating" | "syncing" | "synced" | "offline" | "error";


export interface WorkJournalStoreContextType {
  data: WorkJournalData;
  isHydrated: boolean;
  syncStatus: SyncState;
  // Shift operations
  startShift: (
    targetShiftIdOrOptions?: string | { department?: string; expectedDurationHours?: number },
    options?: { department?: string; expectedDurationHours?: number }
  ) => PersonalShift | undefined;
  endShift: (shiftId?: string) => void;
  transferDepartment: (shiftId: string, newDepartment: string) => void;
  confirmCurrentDepartment: (shiftId: string) => void;
  saveShiftReflection: (shiftId: string, mood: ShiftMood, notes?: string) => void;
  addShift: (newShiftData: Omit<PersonalShift, "id">) => void;
  updateShift: (shiftId: string, updatedFields: Partial<PersonalShift>) => void;
  deleteShift: (shiftId: string) => void;
  // Aliases & shortcuts
  checkOut: (shiftId?: string) => void;
  setShiftMoodAndNotes: (shiftId: string, mood: ShiftMood, notes?: string) => void;
  // Leave operations
  addLeave: (newLeaveData: Omit<LeaveEntry, "id">) => void;
  updateLeave: (leaveId: string, updatedFields: Partial<LeaveEntry>) => void;
  deleteLeave: (leaveId: string) => void;
  // Preferences operations
  updatePreferences: (updatedPrefs: Partial<UserPreferences>) => void;
  addDepartment: (name: string, isPrimary?: boolean) => void;
  removeDepartment: (id: string) => void;
  setPrimaryDepartment: (id: string) => void;
  // Store management
  resetStore: () => void;
  resetTodayShift: () => void;
  // Dev helpers
  devTriggerReminder: (shiftId: string) => void;
  devFastForwardReminder: (shiftId: string) => void;
  devResetReminder: (shiftId: string) => void;
}

const WorkJournalStoreContext = createContext<WorkJournalStoreContextType | undefined>(undefined);

const adapter = new LocalStorageAdapter();

export function parseShiftStartMs(shift: PersonalShift): number {
  if (shift.actualStart && shift.date) {
    const d = new Date(shift.actualStart).getTime();
    if (!isNaN(d)) return d;
  }
  if (shift.date && shift.scheduledStart) {
    const match = shift.scheduledStart.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (match) {
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const period = match[3] ? match[3].toUpperCase() : null;
      if (period === "PM" && hours < 12) hours += 12;
      if (period === "AM" && hours === 12) hours = 0;
      const startDate = new Date(`${shift.date}T00:00:00`);
      startDate.setHours(hours, minutes, 0, 0);
      if (!isNaN(startDate.getTime())) return startDate.getTime();
    }
  }
  return 0;
}

export function parseShiftEndMs(shift: PersonalShift): number {
  const startMs = parseShiftStartMs(shift);
  if (!startMs) return 0;

  if (shift.scheduledStart && shift.scheduledEnd && shift.date) {
    const matchStart = shift.scheduledStart.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    const matchEnd = shift.scheduledEnd.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (matchStart && matchEnd) {
      let sH = parseInt(matchStart[1], 10);
      const sM = parseInt(matchStart[2], 10);
      const sP = matchStart[3] ? matchStart[3].toUpperCase() : null;
      if (sP === "PM" && sH < 12) sH += 12;
      if (sP === "AM" && sH === 12) sH = 0;

      let eH = parseInt(matchEnd[1], 10);
      const eM = parseInt(matchEnd[2], 10);
      const eP = matchEnd[3] ? matchEnd[3].toUpperCase() : null;
      if (eP === "PM" && eH < 12) eH += 12;
      if (eP === "AM" && eH === 12) eH = 0;

      const sMins = sH * 60 + sM;
      let eMins = eH * 60 + eM;
      if (eMins <= sMins) eMins += 24 * 60; // Overnight shift

      const durationMs = (eMins - sMins) * 60 * 1000;
      return startMs + durationMs;
    }
  }

  const durationHours = shift.expectedDurationHours || 12;
  return startMs + durationHours * 60 * 60 * 1000;
}

const DEFAULT_INITIAL_DATA: WorkJournalData = {
  schemaVersion: 2,
  shifts: [],
  leaves: [],
  templates: [],
  preferences: {
    userName: "Dr. Alex Smith",
    userEmail: "alex.smith@hospital.org",
    role: "Resident Physician",
    preferredHospital: "City General Hospital",
    hospitals: ["City General Hospital", "St. Jude Children's", "Metro Emergency Clinic"],
    departments: [
      { id: "dept-1", name: "Emergency Medicine", isPrimary: true },
      { id: "dept-2", name: "ICU / Critical Care", isPrimary: false },
      { id: "dept-3", name: "Pediatrics", isPrimary: false },
    ],
  },
};

export function WorkJournalProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkJournalData>(DEFAULT_INITIAL_DATA);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<SyncState>("updating");
  const syncedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialSyncRef = useRef<boolean>(true);

  const markSynced = () => {
    setSyncStatus("synced");
    if (syncedTimerRef.current) clearTimeout(syncedTimerRef.current);
    syncedTimerRef.current = setTimeout(() => {
      setSyncStatus("idle");
    }, 2500);
  };

  const markError = () => {
    setSyncStatus("error");
    if (syncedTimerRef.current) clearTimeout(syncedTimerRef.current);
    syncedTimerRef.current = setTimeout(() => {
      setSyncStatus("idle");
    }, 3500);
  };

  // Load persisted data after initial hydration & sync with Neon DB
  useEffect(() => {
    const loaded = adapter.loadData();
    const timer = setTimeout(() => {
      if (loaded) {
        // Schema v2 Migration: Migrate legacy single-shift structure to shifts[] once
        if (loaded.schemaVersion !== 2) {
          loaded.schemaVersion = 2;
          if (!Array.isArray(loaded.shifts)) {
            const legacyShift = (loaded as unknown as { shift?: PersonalShift }).shift;
            loaded.shifts = legacyShift ? [legacyShift] : [];
          }
        }
        setData(loaded);
      }
      setIsHydrated(true);
    }, 0);

    const syncFromCloud = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return;
      }
      try {
        const [prefsRes, shiftsRes, leavesRes] = await Promise.all([
          getPreferencesAction(),
          getShiftsAction(),
          getLeavesAction(),
        ]);


        if (!prefsRes.success || !shiftsRes.success || !leavesRes.success) {
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            setSyncStatus("offline");
          } else {
            markError();
          }
          return;
        }

        setData((prev) => {
          let updatedPrefs = prev.preferences;
          if (prefsRes.data) {
            const depts = prefsRes.data.departments || prev.preferences.departments;
            updatedPrefs = {
              ...prev.preferences,
              ...prefsRes.data,
              departments: normalizeDepartments(depts),
            };
          }

          let updatedShifts = prev.shifts;
          if (shiftsRes.data) {
            updatedShifts = shiftsRes.data;
          }

          let updatedLeaves = prev.leaves;
          if (leavesRes.data) {
            updatedLeaves = leavesRes.data;
          }

          const activeShiftInDb = updatedShifts.find((s) => s.status === "active");
          const activeShiftId = activeShiftInDb ? activeShiftInDb.id : prev.activeShiftId;

          return {
            ...prev,
            schemaVersion: 2,
            preferences: updatedPrefs,
            shifts: updatedShifts,
            leaves: updatedLeaves,
            activeShiftId,
          };
        });

        isInitialSyncRef.current = false;
        markSynced();
      } catch (err) {
        console.warn("Neon DB sync failed:", err);
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setSyncStatus("offline");
        } else {
          markError();
        }
      }
    };

    syncFromCloud();

    const handleOnline = () => {
      syncFromCloud();
    };

    const handleOffline = () => {
      setSyncStatus("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      clearTimeout(timer);
      if (syncedTimerRef.current) clearTimeout(syncedTimerRef.current);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Save to localStorage on state changes post-hydration (temporary local backup)
  useEffect(() => {
    if (isHydrated) {
      adapter.saveData(data);
    }
  }, [data, isHydrated]);

  // Derived selectors
  const todayIso = formatDeterministicDateIso(new Date());

  const startShift = (
    targetShiftIdOrOptions?: string | { department?: string; expectedDurationHours?: number },
    options?: { department?: string; expectedDurationHours?: number }
  ): PersonalShift | undefined => {
    // 1. Protection: If an active shift already exists anywhere, focus it and do not start another shift
    const existingActive = data.shifts.find((s) => s.status === "active");
    if (existingActive) {
      setData((prev) => ({ ...prev, activeShiftId: existingActive.id }));
      return existingActive;
    }

    const timeStr = formatDeterministicTime(new Date());
    const dateIso = formatDeterministicDateIso(new Date());
    const dateLabel = formatDeterministicDateLabel(new Date());
    const nowIso = new Date().toISOString();

    let targetShift: PersonalShift | undefined;
    const extraOpts = typeof targetShiftIdOrOptions === "object" ? targetShiftIdOrOptions : options;

    if (typeof targetShiftIdOrOptions === "string") {
      targetShift = data.shifts.find((s) => s.id === targetShiftIdOrOptions);
    } else {
      // Find today's earliest planned/upcoming shift
      targetShift = data.shifts
        .filter((s) => s.date === dateIso && s.status !== "completed" && s.status !== "cancelled")
        .sort((a, b) => parseShiftStartMs(a) - parseShiftStartMs(b))[0];
    }

    // 2. Scenario A — Target shift exists
    if (targetShift && targetShift.status !== "completed") {
      let derivedDuration = targetShift.expectedDurationHours || 12;
      const startMs = parseShiftStartMs(targetShift);
      const endMs = parseShiftEndMs(targetShift);
      if (startMs && endMs && endMs > startMs) {
        derivedDuration = Math.round((endMs - startMs) / (60 * 60 * 1000)) || derivedDuration;
      }

      const initialSegment: DepartmentSegment = {
        id: crypto.randomUUID(),
        department: targetShift.department,
        startTime: nowIso,
      };

      const activatedShift: PersonalShift = {
        ...targetShift,
        actualStart: timeStr,
        status: "active",
        expectedDurationHours: derivedDuration,
        segments: targetShift.segments && targetShift.segments.length > 0 ? targetShift.segments : [initialSegment],
        reminderScheduledTime: calculateHalfwayReminderTime(nowIso, derivedDuration),
      };

      setData((prev) => ({
        ...prev,
        activeShiftId: targetShift!.id,
        shifts: prev.shifts.map((s) => (s.id === targetShift!.id ? activatedShift : s)),
      }));

      saveShiftAction(activatedShift).catch(console.error);
      return activatedShift;
    }

    // 3. Scenario B — Ad-hoc shift
    const newId = crypto.randomUUID();
    const hospital = data.preferences.preferredHospital || "General Hospital";
    const primaryDept =
      data.preferences.departments?.find((d) => d.isPrimary)?.name ||
      data.preferences.departments?.[0]?.name ||
      "Emergency Medicine";

    const selectedDept = extraOpts?.department || primaryDept;
    const selectedDuration = extraOpts?.expectedDurationHours || 12;

    const initialSegment: DepartmentSegment = {
      id: crypto.randomUUID(),
      department: selectedDept,
      startTime: nowIso,
    };

    const newShift: PersonalShift = {
      id: newId,
      date: dateIso,
      dateLabel: dateLabel,
      hospital,
      department: selectedDept,
      shiftType: "custom",
      shiftName: `${selectedDept} Shift`,
      scheduledStart: timeStr,
      scheduledEnd: timeStr,
      actualStart: timeStr,
      expectedDurationHours: selectedDuration,
      status: "active",
      segments: [initialSegment],
      reminderScheduledTime: calculateHalfwayReminderTime(nowIso, selectedDuration),
    };

    setData((prev) => ({
      ...prev,
      activeShiftId: newId,
      shifts: [newShift, ...prev.shifts],
    }));

    saveShiftAction(newShift).catch(console.error);
    return newShift;
  };

  // Periodic tick for shift auto-activation (upcoming -> active) and missed status (upcoming -> missed)
  useEffect(() => {
    if (!isHydrated || !data.shifts || data.shifts.length === 0) return;

    const checkShiftLifecycle = () => {
      const now = Date.now();
      const hasActive = data.shifts.some((s) => s.status === "active");
      let updated = false;

      const nextShifts = data.shifts.map((s) => {
        if (s.status !== "upcoming") return s;

        const startMs = parseShiftStartMs(s);
        const endMs = parseShiftEndMs(s);

        if (!startMs || !endMs) return s;

        // 1. Shift window passed completely without starting -> mark "missed"
        if (now >= endMs) {
          updated = true;
          return { ...s, status: "missed" as ShiftStatus };
        }

        // 2. Scheduled start time reached AND no other shift is active -> auto activate!
        if (now >= startMs && now < endMs && !hasActive) {
          updated = true;
          const timeStr = formatDeterministicTime(new Date());
          const nowIso = new Date().toISOString();
          const derivedDuration = Math.round((endMs - startMs) / (60 * 60 * 1000)) || 12;
          const initialSegment: DepartmentSegment = {
            id: crypto.randomUUID(),
            department: s.department,
            startTime: nowIso,
          };
          return {
            ...s,
            actualStart: timeStr,
            status: "active" as ShiftStatus,
            expectedDurationHours: derivedDuration,
            segments: s.segments && s.segments.length > 0 ? s.segments : [initialSegment],
            reminderScheduledTime: calculateHalfwayReminderTime(nowIso, derivedDuration),
          };
        }

        return s;
      });

      if (updated) {
        const activeInNext = nextShifts.find((s) => s.status === "active");
        setData((prev) => ({
          ...prev,
          shifts: nextShifts,
          activeShiftId: activeInNext ? activeInNext.id : prev.activeShiftId,
        }));
        nextShifts.forEach((s) => saveShiftAction(s).catch(console.error));
      }
    };

    checkShiftLifecycle();
    const interval = setInterval(checkShiftLifecycle, 1000);
    return () => clearInterval(interval);
  }, [isHydrated, data.shifts]);

  const endShift = (shiftId?: string) => {
    const targetId = shiftId || data.activeShiftId || data.shifts.find((s) => s.status === "active")?.id;
    if (!targetId) return;

    const timeStr = formatDeterministicTime(new Date());
    const nowIso = new Date().toISOString();
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      activeShiftId: prev.activeShiftId === targetId ? undefined : prev.activeShiftId,
      shifts: prev.shifts.map((s) => {
        if (s.id === targetId) {
          const updatedSegments = (s.segments || []).map((seg) =>
            !seg.endTime ? { ...seg, endTime: nowIso } : seg
          );

          updatedShift = {
            ...s,
            actualEnd: timeStr,
            status: "completed",
            segments: updatedSegments,
          };
          return updatedShift;
        }
        return s;
      }),
    }));

    if (updatedShift) {
      saveShiftAction(updatedShift).catch(console.error);
    }
  };

  const transferDepartment = (shiftId: string, newDepartment: string) => {
    const nowIso = new Date().toISOString();
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          const currentSegments = s.segments || [];
          const closedSegments = currentSegments.map((seg) =>
            !seg.endTime ? { ...seg, endTime: nowIso } : seg
          );

          const newSegment: DepartmentSegment = {
            id: crypto.randomUUID(),
            department: newDepartment,
            startTime: nowIso,
          };

          updatedShift = {
            ...s,
            department: newDepartment, // Current primary department updated to active segment
            segments: [...closedSegments, newSegment],
            lastReminderAt: nowIso,
            lastReminderResponse: "transferred",
          };
          return updatedShift;
        }
        return s;
      }),
    }));

    if (updatedShift) {
      saveShiftAction(updatedShift).catch(console.error);
    }
  };

  const confirmCurrentDepartment = (shiftId: string) => {
    const nowIso = new Date().toISOString();
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          updatedShift = {
            ...s,
            lastReminderAt: nowIso,
            lastReminderResponse: "confirmed",
          };
          return updatedShift;
        }
        return s;
      }),
    }));

    if (updatedShift) {
      saveShiftAction(updatedShift).catch(console.error);
    }
  };

  const saveShiftReflection = (shiftId: string, mood: ShiftMood, notes?: string) => {
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          updatedShift = {
            ...s,
            mood,
            notes,
          };
          return updatedShift;
        }
        return s;
      }),
    }));

    if (updatedShift) {
      saveShiftAction(updatedShift).catch(console.error);
    }
  };

  const addShift = (newShiftData: Omit<PersonalShift, "id">) => {
    const newShift: PersonalShift = {
      ...newShiftData,
      id: crypto.randomUUID(),
    };

    setData((prev) => ({
      ...prev,
      shifts: [newShift, ...prev.shifts],
    }));

    saveShiftAction(newShift).catch(console.error);
    NotificationEventBus.emit({
      version: 1,
      id: `schedule-update-${newShift.id}-${Date.now()}`,
      type: "schedule_updated",
      shiftId: newShift.id,
      title: "Schedule Updated",
      body: `New shift scheduled for ${newShift.dateLabel || newShift.date} in ${newShift.department}.`,
      deepLink: "/home",
      tag: `schedule-update-${newShift.id}`,
      timestamp: new Date().toISOString(),
    });
  };

  const updateShift = (shiftId: string, updatedFields: Partial<PersonalShift>) => {
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          updatedShift = { ...s, ...updatedFields };
          return updatedShift;
        }
        return s;
      }),
    }));

    if (updatedShift) {
      saveShiftAction(updatedShift).catch(console.error);
    }
  };

  const deleteShift = (shiftId: string) => {
    setData((prev) => ({
      ...prev,
      activeShiftId: prev.activeShiftId === shiftId ? undefined : prev.activeShiftId,
      shifts: prev.shifts.filter((s) => s.id !== shiftId),
    }));

    deleteShiftAction(shiftId).catch(console.error);
  };

  const checkOut = (shiftId?: string) => {
    endShift(shiftId);
  };

  const setShiftMoodAndNotes = (shiftId: string, mood: ShiftMood, notes?: string) => {
    saveShiftReflection(shiftId, mood, notes);
  };

  const addLeave = (newLeaveData: Omit<LeaveEntry, "id">) => {
    const newLeave: LeaveEntry = {
      ...newLeaveData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      leaves: [newLeave, ...prev.leaves],
    }));

    saveLeaveAction(newLeave).catch(console.error);
  };

  const updateLeave = (leaveId: string, updatedFields: Partial<LeaveEntry>) => {
    let updatedLeave: LeaveEntry | undefined;

    setData((prev) => ({
      ...prev,
      leaves: prev.leaves.map((l) => {
        if (l.id === leaveId) {
          updatedLeave = { ...l, ...updatedFields };
          return updatedLeave;
        }
        return l;
      }),
    }));

    if (updatedLeave) {
      saveLeaveAction(updatedLeave).catch(console.error);
    }
  };

  const deleteLeave = (leaveId: string) => {
    setData((prev) => ({
      ...prev,
      leaves: prev.leaves.filter((l) => l.id !== leaveId),
    }));

    deleteLeaveAction(leaveId).catch(console.error);
  };

  const updatePreferences = (updatedPrefs: Partial<UserPreferences>) => {
    setData((prev) => {
      const merged = { ...prev.preferences, ...updatedPrefs };
      savePreferencesAction(merged).catch(console.error);
      return { ...prev, preferences: merged };
    });
  };

  const addDepartment = (name: string, isPrimary: boolean = false) => {
    setData((prev) => {
      const currentDepts = prev.preferences.departments || [];
      const isFirst = currentDepts.length === 0;
      const newDept: DepartmentItem = {
        id: `dept-${Date.now()}`,
        name: name.trim(),
        isPrimary: isFirst ? true : isPrimary,
      };

      const updatedDepts = isPrimary
        ? currentDepts.map((d) => ({ ...d, isPrimary: false })).concat(newSegmentToDept(newDept))
        : [...currentDepts, newDept];

      const merged = { ...prev.preferences, departments: updatedDepts };
      savePreferencesAction(merged).catch(console.error);
      return { ...prev, preferences: merged };
    });
  };

  function newSegmentToDept(d: DepartmentItem): DepartmentItem {
    return { ...d, isPrimary: true };
  }

  const removeDepartment = (id: string) => {
    setData((prev) => {
      const currentDepts = prev.preferences.departments || [];
      const updatedDepts = currentDepts.filter((d) => d.id !== id);

      if (updatedDepts.length > 0 && !updatedDepts.some((d) => d.isPrimary)) {
        updatedDepts[0].isPrimary = true;
      }

      const merged = { ...prev.preferences, departments: updatedDepts };
      savePreferencesAction(merged).catch(console.error);
      return { ...prev, preferences: merged };
    });
  };

  const setPrimaryDepartment = (id: string) => {
    setData((prev) => {
      const currentDepts = prev.preferences.departments || [];
      const updatedDepts = currentDepts.map((d) => ({
        ...d,
        isPrimary: d.id === id,
      }));

      const merged = { ...prev.preferences, departments: updatedDepts };
      savePreferencesAction(merged).catch(console.error);
      return { ...prev, preferences: merged };
    });
  };

  const resetStore = () => {
    setData(DEFAULT_INITIAL_DATA);
    adapter.clearData();
  };

  const resetTodayShift = () => {
    setData((prev) => ({
      ...prev,
      activeShiftId: undefined,
      shifts: prev.shifts.filter((s) => s.date !== todayIso),
    }));
  };

  const devTriggerReminder = (shiftId: string) => {
    NotificationEventBus.emit({
      version: 1,
      id: `dev-reminder-${shiftId}-${Date.now()}`,
      type: "shift_reminder",
      shiftId,
      title: "Halfway Through Your Shift (Dev Test)",
      body: "Manual trigger: Confirm your current department or record a transfer.",
      deepLink: "/home",
      tag: `shift-reminder-${shiftId}`,
      timestamp: new Date().toISOString(),
    });
  };

  const devFastForwardReminder = (shiftId: string) => {
    setData((prev) => ({

      ...prev,
      shifts: prev.shifts.map((s) =>
        s.id === shiftId
          ? {
              ...s,
              reminderScheduledTime: new Date(Date.now() - 5000).toISOString(),
            }
          : s
      ),
    }));
  };

  const devResetReminder = (shiftId: string) => {
    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) =>
        s.id === shiftId
          ? {
              ...s,
              lastReminderAt: undefined,
              lastReminderResponse: undefined,
              reminderScheduledTime: calculateHalfwayReminderTime(s.actualStart || s.date, s.expectedDurationHours || 12),
            }
          : s
      ),
    }));
  };

  return (
    <WorkJournalStoreContext.Provider
      value={{
        data,
        isHydrated,
        syncStatus,
        startShift,
        endShift,
        transferDepartment,
        confirmCurrentDepartment,
        saveShiftReflection,
        addShift,
        updateShift,
        deleteShift,
        checkOut,
        setShiftMoodAndNotes,
        addLeave,
        updateLeave,
        deleteLeave,
        updatePreferences,
        addDepartment,
        removeDepartment,
        setPrimaryDepartment,
        resetStore,
        resetTodayShift,
        devTriggerReminder,
        devFastForwardReminder,
        devResetReminder,
      }}
    >
      {children}
    </WorkJournalStoreContext.Provider>
  );
}

export function useWorkJournalStore() {
  const context = useContext(WorkJournalStoreContext);
  if (!context) {
    throw new Error("useWorkJournalStore must be used within a WorkJournalProvider");
  }
  return context;
}
