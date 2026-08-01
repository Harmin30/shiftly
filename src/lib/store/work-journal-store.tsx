"use client";

import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from "react";
import type { PersonalShift, LeaveEntry, ShiftTemplate, WorkJournalData, ShiftMood, DepartmentSegment } from "./types";
import { LocalStorageAdapter, DEFAULT_INITIAL_DATA } from "./storage";
import { formatDeterministicTime, formatDeterministicDateIso, formatDeterministicDateLabel } from "@/lib/utils";
import { getShiftsAction, saveShiftAction, deleteShiftAction } from "@/app/actions/shifts";
import { getLeavesAction, saveLeaveAction, deleteLeaveAction } from "@/app/actions/leaves";
import { getPreferencesAction, savePreferencesAction } from "@/app/actions/preferences";
import type { UserPreferences } from "./types";
import { normalizeDepartments } from "./types";
import { calculateHalfwayReminderTime } from "@/lib/services/shift-reminder-service";
import { NotificationEventBus } from "@/lib/pwa/notification-event-bus";


export type SyncState = "idle" | "updating" | "syncing" | "synced" | "error" | "offline";

export interface WorkJournalStoreContextType {
  data: WorkJournalData;
  syncStatus: SyncState;
  todayShift?: PersonalShift;
  previousActiveShift?: PersonalShift;
  isHydrated: boolean;
  startShift: (options?: { department?: string; expectedDurationHours?: number }) => PersonalShift | undefined;
  endShift: (shiftId?: string) => void;
  confirmCurrentDepartment: (shiftId: string) => void;
  transferDepartment: (shiftId: string, newDept: string) => void;
  saveShiftReflection: (shiftId: string, mood: ShiftMood, notes?: string) => void;
  updatePreferences: (prefs: UserPreferences) => Promise<void>;
  checkIn: (shiftId?: string) => void;
  checkOut: (shiftId?: string) => void;
  setShiftMoodAndNotes: (shiftId: string, mood: ShiftMood, notes?: string) => void;
  addShift: (shift: Omit<PersonalShift, "id">) => void;
  updateShift: (shiftId: string, updatedFields: Partial<PersonalShift>) => void;
  deleteShift: (shiftId: string) => void;
  addLeave: (leave: Omit<LeaveEntry, "id">) => void;
  updateLeave: (leaveId: string, updatedFields: Partial<LeaveEntry>) => void;
  deleteLeave: (leaveId: string) => void;
  addTemplate: (template: Omit<ShiftTemplate, "id">) => void;
  resetStore: () => void;
  resetTodayShift: () => void;
  // Development-only helpers (no-ops in production conceptually; guarded at call site)
  devTriggerReminder: (shiftId: string) => void;
  devFastForwardReminder: (shiftId: string) => void;
  devResetReminder: (shiftId: string) => void;
}

const WorkJournalStoreContext = createContext<WorkJournalStoreContextType | undefined>(undefined);

const adapter = new LocalStorageAdapter();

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
        setData(loaded);
      }
      setIsHydrated(true);
    }, 0);

    const syncFromCloud = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return;
      }
      
      setSyncStatus(isInitialSyncRef.current ? "updating" : "syncing");

      try {
        // Hydration Sequence: Resolve User -> Hydrate Profile/Preferences -> Hydrate Shifts -> Hydrate Leaves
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

  // Today's shift resolution (matches today's date strictly)
  const todayIso = formatDeterministicDateIso(new Date());
  const todayShift =
    data.shifts.find((s) => s.id === data.activeShiftId && s.date === todayIso) ||
    data.shifts.find((s) => s.date === todayIso);

  // Check for active shift left over from a previous day ("Forgot to End Shift")
  const previousActiveShift = data.shifts.find(
    (s) => s.status === "active" && s.date !== todayIso
  );

  const startShift = (options?: { department?: string; expectedDurationHours?: number }): PersonalShift | undefined => {
    // 1. Protection: If an active shift already exists anywhere, focus it and do not create duplicates
    const existingActive = data.shifts.find((s) => s.status === "active");
    if (existingActive) {
      setData((prev) => ({ ...prev, activeShiftId: existingActive.id }));
      return existingActive;
    }

    const timeStr = formatDeterministicTime(new Date());
    const dateIso = formatDeterministicDateIso(new Date());
    const dateLabel = formatDeterministicDateLabel(new Date());
    const nowIso = new Date().toISOString();

    // 2. Scenario A — Today has a planned shift that is not active yet
    if (todayShift && todayShift.status !== "completed") {
      let derivedDuration = 12;
      if (todayShift.scheduledStart && todayShift.scheduledEnd) {
        const [sh, sm] = todayShift.scheduledStart.split(":").map(Number);
        const [eh, em] = todayShift.scheduledEnd.split(":").map(Number);
        if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
          const startMins = sh * 60 + sm;
          let endMins = eh * 60 + em;
          if (endMins <= startMins) endMins += 24 * 60;
          derivedDuration = Math.round((endMins - startMins) / 60);
        }
      }

      const initialSegment: DepartmentSegment = {
        id: crypto.randomUUID(),
        department: todayShift.department,
        startTime: nowIso,
      };

      const activatedShift: PersonalShift = {
        ...todayShift,
        actualStart: timeStr,
        status: "active",
        expectedDurationHours: derivedDuration,
        segments: todayShift.segments && todayShift.segments.length > 0 ? todayShift.segments : [initialSegment],
        reminderScheduledTime: calculateHalfwayReminderTime(nowIso, derivedDuration),
      };

      setData((prev) => ({
        ...prev,
        activeShiftId: todayShift.id,
        shifts: prev.shifts.map((s) => (s.id === todayShift.id ? activatedShift : s)),
      }));

      saveShiftAction(activatedShift).catch(console.error);
      return activatedShift;
    }

    // 3. Scenario B — No planned shift for today
    const newId = crypto.randomUUID();
    const hospital = data.preferences.preferredHospital || "General Hospital";
    const primaryDept =
      data.preferences.departments?.find((d) => d.isPrimary)?.name ||
      data.preferences.departments?.[0]?.name ||
      "Emergency Medicine";

    const selectedDept = options?.department || primaryDept;
    const selectedDuration = options?.expectedDurationHours || 12;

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

  const endShift = (shiftId?: string) => {
    const targetId = shiftId || data.activeShiftId || todayShift?.id || previousActiveShift?.id;
    if (!targetId) return;

    const timeStr = formatDeterministicTime(new Date());
    const nowIso = new Date().toISOString();
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === targetId) {
          const existingSegments = s.segments || [];
          const closedSegments = existingSegments.map((seg, idx) =>
            idx === existingSegments.length - 1 && !seg.endTime
              ? { ...seg, endTime: nowIso }
              : seg
          );

          updatedShift = {
            ...s,
            status: "completed",
            actualEnd: s.actualEnd || timeStr,
            segments: closedSegments.length > 0 ? closedSegments : undefined,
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

  const transferDepartment = (shiftId: string, newDept: string) => {
    const nowIso = new Date().toISOString();
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          const existingSegments = s.segments || [
            {
              id: crypto.randomUUID(),
              department: s.department,
              startTime: nowIso,
            },
          ];

          const closedSegments = existingSegments.map((seg, idx) =>
            idx === existingSegments.length - 1 && !seg.endTime
              ? { ...seg, endTime: nowIso }
              : seg
          );

          const newSegment: DepartmentSegment = {
            id: crypto.randomUUID(),
            department: newDept,
            startTime: nowIso,
          };

          updatedShift = {
            ...s,
            department: newDept,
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
      NotificationEventBus.emit({
        version: 1,
        id: `shift-change-${updatedShift.id}-${Date.now()}`,
        type: "shift_changed",
        shiftId: updatedShift.id,
        title: "Department Transferred",
        body: `Your active shift was transferred to ${newDept}.`,
        deepLink: "/home",
        tag: `shift-change-${updatedShift.id}`,
        timestamp: new Date().toISOString(),
      });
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

  const updatePreferences = async (newPrefs: UserPreferences) => {
    setData((prev) => ({
      ...prev,
      preferences: newPrefs,
    }));
    await savePreferencesAction(newPrefs);
  };

  const checkIn = () => {
    startShift();
  };

  const checkOut = (shiftId?: string) => {
    endShift(shiftId);
  };

  const setShiftMoodAndNotes = (shiftId: string, mood: ShiftMood, notes?: string) => {
    saveShiftReflection(shiftId, mood, notes);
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
    deleteShiftAction(shiftId).catch(console.error);
    setData((prev) => ({
      ...prev,
      activeShiftId: prev.activeShiftId === shiftId ? undefined : prev.activeShiftId,
      shifts: prev.shifts.filter((s) => s.id !== shiftId),
    }));
  };

  const addLeave = (newLeaveData: Omit<LeaveEntry, "id">) => {
    const newLeave: LeaveEntry = {
      ...newLeaveData,
      id: crypto.randomUUID(),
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
    deleteLeaveAction(leaveId).catch(console.error);
    setData((prev) => ({
      ...prev,
      leaves: prev.leaves.filter((l) => l.id !== leaveId),
    }));
  };

  const addTemplate = (newTplData: Omit<ShiftTemplate, "id">) => {
    const newTpl: ShiftTemplate = {
      ...newTplData,
      id: crypto.randomUUID(),
    };

    setData((prev) => ({
      ...prev,
      templates: [...prev.templates, newTpl],
    }));
  };

  const resetStore = () => {
    adapter.clearData();
    setData(DEFAULT_INITIAL_DATA);
  };

  const resetTodayShift = () => {
    if (todayShift?.id) {
      deleteShiftAction(todayShift.id).catch((err) => {
        console.warn("Failed to delete shift from DB:", err);
      });
      setData((prev) => ({
        ...prev,
        activeShiftId: prev.activeShiftId === todayShift.id ? undefined : prev.activeShiftId,
        shifts: prev.shifts.filter((s) => s.id !== todayShift.id),
      }));
    } else if (data.activeShiftId) {
      setData((prev) => ({
        ...prev,
        activeShiftId: undefined,
      }));
    }
  };

  // ── Development-only helpers ──────────────────────────────────────────────
  // These mutate the in-memory shift to enable rapid UI testing without
  // modifying any production reminder scheduling logic.

  /** Opens the DepartmentTransferDialog immediately (UI test — no state mutation). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const devTriggerReminder = (_shiftId: string) => {
    // Caller in DeveloperTools controls dialog state; no-op hook for interface symmetry.
  };

  /** Sets reminderScheduledTime = now so isReminderDue() returns true on next tick. */
  const devFastForwardReminder = (shiftId: string) => {
    const nowIso = new Date().toISOString();
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          updatedShift = {
            ...s,
            reminderScheduledTime: nowIso,
            lastReminderAt: undefined,
            lastReminderResponse: undefined,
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

  /** Clears reminder response so the reminder can be tested again. */
  const devResetReminder = (shiftId: string) => {
    let updatedShift: PersonalShift | undefined;

    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) => {
        if (s.id === shiftId) {
          updatedShift = {
            ...s,
            lastReminderAt: undefined,
            lastReminderResponse: undefined,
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

  return (
    <WorkJournalStoreContext.Provider
      value={{
        data,
        syncStatus,
        todayShift,
        previousActiveShift,
        isHydrated,
        startShift,
        endShift,
        confirmCurrentDepartment,
        transferDepartment,
        saveShiftReflection,
        updatePreferences,
        checkIn,
        checkOut,
        setShiftMoodAndNotes,
        addShift,
        updateShift,
        deleteShift,
        addLeave,
        updateLeave,
        deleteLeave,
        addTemplate,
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

export function useWorkJournalStore(): WorkJournalStoreContextType {
  const context = useContext(WorkJournalStoreContext);
  if (!context) {
    throw new Error("useWorkJournalStore must be used within a WorkJournalProvider");
  }
  return context;
}
