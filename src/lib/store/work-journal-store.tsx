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
import { StartupLogger } from "@/lib/utils/startup-logger";
import { getShiftsAction, saveShiftAction, deleteShiftAction } from "@/app/actions/shifts";
import { getLeavesAction, saveLeaveAction, deleteLeaveAction } from "@/app/actions/leaves";
import { getPreferencesAction, savePreferencesAction } from "@/app/actions/preferences";

import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";

export type SyncState = "idle" | "updating" | "syncing" | "synced" | "offline" | "error";

export interface WorkJournalStoreContextType {
  data: WorkJournalData;
  isHydrated: boolean;
  isInitialSyncComplete: boolean;
  syncStatus: SyncState;
  // Shift operations
  startShift: (
    targetShiftIdOrOptions?: string | { department?: string; expectedDurationHours?: number },
    options?: { department?: string; expectedDurationHours?: number }
  ) => PersonalShift | undefined;
  endShift: (shiftId?: string, mood?: ShiftMood, notes?: string) => void;
  transferDepartment: (shiftId: string, newDepartment: string) => void;
  confirmCurrentDepartment: (shiftId: string) => void;
  saveShiftReflection: (shiftId: string, mood: ShiftMood, notes?: string) => void;
  addShift: (newShiftData: Omit<PersonalShift, "id">) => void;
  updateShift: (shiftId: string, updatedFields: Partial<PersonalShift>) => void;
  deleteShift: (shiftId: string) => void;
  // Aliases & shortcuts
  checkOut: (shiftId?: string, mood?: ShiftMood, notes?: string) => void;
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
  return ShiftTimingEngine.getShiftStartMs(shift);
}

export function parseShiftEndMs(shift: PersonalShift): number {
  return ShiftTimingEngine.getExpectedEndTimeMs(shift);
}

const DEFAULT_INITIAL_DATA: WorkJournalData = {
  schemaVersion: 2,
  shifts: [],
  leaves: [],
  templates: [],
  preferences: {
    userName: "",
    userEmail: "",
    role: "",
    preferredHospital: "",
    hospitals: [],
    departments: [
      { id: "dept-1", name: "Emergency Medicine", isPrimary: true },
    ],
  },
};

export function WorkJournalProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkJournalData>(() => {
    // Lazy initializer: local-first hydration runs during first render (no effect needed)
    if (typeof window === "undefined") return DEFAULT_INITIAL_DATA;
    const loaded = adapter.loadData();
    if (loaded) {
      if (loaded.schemaVersion !== 2) {
        loaded.schemaVersion = 2;
        if (!Array.isArray(loaded.shifts)) {
          const legacyShift = (loaded as unknown as { shift?: PersonalShift }).shift;
          loaded.shifts = legacyShift ? [legacyShift] : [];
        }
      }
      return loaded;
    }
    return DEFAULT_INITIAL_DATA;
  });
  const [isHydrated] = useState<boolean>(() => typeof window !== "undefined");
  const [isInitialSyncComplete, setIsInitialSyncComplete] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<SyncState>("idle");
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

  // Deferred Background Cloud Sync (local hydration handled by useState lazy initializer above)
  useEffect(() => {
    StartupLogger.markLocalDataRestored();

    // Background Sync helper
    const syncFromCloud = async () => {
      StartupLogger.markBackgroundSyncStarted();
      try {
        // Do NOT check navigator.onLine here — it is unreliable during cold start
        // (iOS/Android can report false before the OS network stack is ready).
        // The reliable "offline" window event (below) handles that transition.
        setSyncStatus("updating");

        const [prefsRes, shiftsRes, leavesRes] = await Promise.all([
          getPreferencesAction(),
          getShiftsAction(),
          getLeavesAction(),
        ]);

        if (!prefsRes.success || !shiftsRes.success || !leavesRes.success) {
          // Treat sync failures as errors, not offline — navigator.onLine is
          // unreliable at startup. The OS "offline" event will correctly set
          // the offline state if the device is genuinely disconnected.
          markError();
          return;
        }

        setData((prev) => {
          let updatedPrefs = prev.preferences;
          if (prefsRes.data) {
            const cloud = prefsRes.data;
            const prevP = prev.preferences;
            const cloudDepts = cloud.departments && cloud.departments.length > 0 ? cloud.departments : null;

            updatedPrefs = {
              ...prevP,
              userName: cloud.userName || prevP.userName || "",
              userEmail: cloud.userEmail || prevP.userEmail || "",
              role: cloud.role || prevP.role || "",
              preferredHospital: cloud.preferredHospital || prevP.preferredHospital || "",
              departments: normalizeDepartments(cloudDepts || prevP.departments),
              primaryDepartmentId: cloud.primaryDepartmentId || prevP.primaryDepartmentId,
            };
          }

          let updatedShifts = prev.shifts;
          if (shiftsRes.data) {
            const mergedMap = new Map<string, PersonalShift>();

            shiftsRes.data.forEach((cloudShift) => {
              const localMatch = prev.shifts.find((s) => s.id === cloudShift.id);
              if (localMatch) {
                mergedMap.set(cloudShift.id, {
                  ...cloudShift,
                  mood: cloudShift.mood || localMatch.mood,
                  notes: cloudShift.notes || localMatch.notes,
                  actualEnd: cloudShift.actualEnd || localMatch.actualEnd,
                  status: cloudShift.status === "completed" || localMatch.status === "completed" ? "completed" : cloudShift.status,
                });
              } else {
                mergedMap.set(cloudShift.id, cloudShift);
              }
            });

            prev.shifts.forEach((localShift) => {
              if (!mergedMap.has(localShift.id)) {
                mergedMap.set(localShift.id, localShift);
              }
            });

            updatedShifts = Array.from(mergedMap.values());
          }

          let updatedLeaves = prev.leaves;
          if (leavesRes.data) {
            const mergedLeavesMap = new Map<string, LeaveEntry>();
            leavesRes.data.forEach((cloudLeave) => {
              mergedLeavesMap.set(cloudLeave.id, cloudLeave);
            });
            prev.leaves.forEach((localLeave) => {
              if (!mergedLeavesMap.has(localLeave.id)) {
                mergedLeavesMap.set(localLeave.id, localLeave);
              }
            });
            updatedLeaves = Array.from(mergedLeavesMap.values());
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
        // Treat network errors during sync as errors, not offline — avoids
        // false "offline" state during cold start when navigator.onLine may
        // not yet reflect actual connectivity. The OS "offline" event handles
        // genuine disconnection transitions reliably.
        markError();
      } finally {
        setIsInitialSyncComplete(true);
      }
    };

    // 3. Schedule Background Sync via requestIdleCallback so first paint is uninterrupted
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => {
        syncFromCloud();
      });
    } else {
      timeoutId = setTimeout(() => {
        syncFromCloud();
      }, 100);
    }

    const handleOnline = () => {
      syncFromCloud();
    };

    const handleOffline = () => {
      setSyncStatus("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      if (idleId !== null && typeof window !== "undefined" && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) clearTimeout(timeoutId);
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
      const durationMins = ShiftTimingEngine.getPlannedDurationMinutes(targetShift);
      const derivedDurationHours = parseFloat((durationMins / 60).toFixed(4));

      const initialSegment: DepartmentSegment = {
        id: crypto.randomUUID(),
        department: targetShift.department,
        startTime: nowIso,
      };

      const activatedShift: PersonalShift = {
        ...targetShift,
        actualStart: timeStr,
        status: "active",
        expectedDurationHours: derivedDurationHours,
        segments: targetShift.segments && targetShift.segments.length > 0 ? targetShift.segments : [initialSegment],
        reminderScheduledTime: calculateHalfwayReminderTime(nowIso, derivedDurationHours),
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

  // Periodic check for shift auto-expiration (upcoming -> missed)
  useEffect(() => {
    if (!isHydrated || !data.shifts || data.shifts.length === 0) return;

    const checkShiftLifecycle = () => {
      const now = Date.now();
      let updated = false;

      const nextShifts = data.shifts.map((s) => {
        if (s.status !== "upcoming") return s;

        const startMs = parseShiftStartMs(s);
        const endMs = parseShiftEndMs(s);

        if (!startMs || !endMs) return s;

        // Shift window passed completely without manual check-in -> mark "missed"
        if (now > endMs) {
          updated = true;
          return { ...s, status: "missed" as ShiftStatus };
        }

        return s;
      });

      if (updated) {
        setData((prev) => ({ ...prev, shifts: nextShifts }));
      }
    };

    checkShiftLifecycle();
    const interval = setInterval(checkShiftLifecycle, 60000); // Check every 60s
    return () => clearInterval(interval);
  }, [isHydrated, data.shifts]);

  const endShift = (shiftId?: string, mood?: ShiftMood, notes?: string) => {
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
            actualEnd: s.actualEnd || timeStr,
            status: "completed",
            segments: updatedSegments,
            mood: mood !== undefined ? mood : s.mood,
            notes: notes !== undefined ? notes : s.notes,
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
      // Server action fired via queueMicrotask so it runs after setState commits,
      // never inside the updater — avoids "Cannot update Router while rendering" error
      queueMicrotask(() => savePreferencesAction(merged).catch(console.error));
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
      queueMicrotask(() => savePreferencesAction(merged).catch(console.error));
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
      queueMicrotask(() => savePreferencesAction(merged).catch(console.error));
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
      queueMicrotask(() => savePreferencesAction(merged).catch(console.error));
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
      title: "🔔 Mid-Shift Check-in (Dev Test)",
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
        isInitialSyncComplete,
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
