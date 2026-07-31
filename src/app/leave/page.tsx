"use client";

import { useState, useMemo } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore } from "@/lib/store";
import type { LeaveEntry, LeaveType } from "@/lib/store/types";
import { Palmtree, Calendar, CalendarCheck } from "lucide-react";
import {
  LeaveList,
  EmptyLeaveState,
  LeaveDetailSheet,
  LeaveDialog,
} from "@/features/leave/components";

export default function LeavePage() {
  const { data, updateLeave, deleteLeave } = useWorkJournalStore();
  const [selectedLeave, setSelectedLeave] = useState<LeaveEntry | undefined>(undefined);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState<boolean>(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState<boolean>(false);

  const todayIso = new Date().toISOString().split("T")[0];
  const currentYearStr = new Date().getFullYear().toString();

  const { upcomingLeaves, pastLeaves, upcomingCount, takenCount, thisYearTotal } = useMemo(() => {
    const upcoming: LeaveEntry[] = [];
    const past: LeaveEntry[] = [];
    let takenInCurrentYear = 0;
    let totalInCurrentYear = 0;

    const sortedLeaves = [...data.leaves].sort((a, b) => {
      const da = a.startDate || a.date || "";
      const db = b.startDate || b.date || "";
      return db.localeCompare(da);
    });

    sortedLeaves.forEach((l) => {
      const dateStr = l.startDate || l.date || "";

      if (dateStr.startsWith(currentYearStr)) {
        totalInCurrentYear += 1;
      }

      if (dateStr >= todayIso) {
        upcoming.push(l);
      } else {
        past.push(l);
        if (dateStr.startsWith(currentYearStr)) {
          takenInCurrentYear += 1;
        }
      }
    });

    // Sort upcoming ascending (nearest first)
    upcoming.sort((a, b) => {
      const da = a.startDate || a.date || "";
      const db = b.startDate || b.date || "";
      return da.localeCompare(db);
    });

    return {
      upcomingLeaves: upcoming,
      pastLeaves: past,
      upcomingCount: upcoming.length,
      takenCount: takenInCurrentYear,
      thisYearTotal: totalInCurrentYear,
    };
  }, [data.leaves, todayIso, currentYearStr]);

  const handleSelectLeave = (leave: LeaveEntry) => {
    setSelectedLeave(leave);
    setIsDetailSheetOpen(true);
  };

  const handleEditLeave = (leave: LeaveEntry) => {
    setSelectedLeave(leave);
    setIsEditDialogOpen(true);
  };

  const handleSaveEditedLeave = (leaveData: {
    date: string;
    leaveType: LeaveType;
    reason?: string;
    daysCount: number;
  }) => {
    if (selectedLeave) {
      updateLeave(selectedLeave.id, {
        startDate: leaveData.date,
        endDate: leaveData.date,
        date: leaveData.date,
        leaveType: leaveData.leaveType,
        reason: leaveData.reason,
        daysCount: leaveData.daysCount,
      });
    }
  };

  return (
    <AppShell>
      <div className="max-w-md md:max-w-3xl lg:max-w-4xl mx-auto space-y-6 pb-24 pt-2 transition-all">
        {/* Header */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Palmtree className="h-6 w-6 text-purple-500 shrink-0" />
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Leave</h1>
          </div>
          <p className="text-xs font-semibold text-muted-foreground">
            Manage your upcoming and past leave
          </p>
        </div>

        {/* 3 Summary Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[10px] font-bold uppercase tracking-wider">Upcoming</span>
              <Palmtree className="h-3.5 w-3.5 text-purple-500 shrink-0" />
            </div>
            <span className="text-2xl font-black font-mono text-foreground block tracking-tight">
              {upcomingCount}
            </span>
          </div>

          <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[10px] font-bold uppercase tracking-wider">Taken</span>
              <CalendarCheck className="h-3.5 w-3.5 text-purple-500 shrink-0" />
            </div>
            <span className="text-2xl font-black font-mono text-foreground block tracking-tight">
              {takenCount}
            </span>
          </div>

          <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[10px] font-bold uppercase tracking-wider">This Year</span>
              <Calendar className="h-3.5 w-3.5 text-purple-500 shrink-0" />
            </div>
            <span className="text-2xl font-black font-mono text-foreground block tracking-tight">
              {thisYearTotal}
            </span>
          </div>
        </div>

        {/* Content Section */}
        {data.leaves.length === 0 ? (
          <EmptyLeaveState />
        ) : (
          <LeaveList
            upcomingLeaves={upcomingLeaves}
            pastLeaves={pastLeaves}
            onSelectLeave={handleSelectLeave}
          />
        )}
      </div>

      {/* Leave Detail Sheet */}
      <LeaveDetailSheet
        isOpen={isDetailSheetOpen}
        onClose={() => setIsDetailSheetOpen(false)}
        leave={selectedLeave}
        onEdit={handleEditLeave}
        onDelete={deleteLeave}
      />

      {/* Edit Leave Dialog */}
      <LeaveDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        initialLeave={selectedLeave}
        onSave={handleSaveEditedLeave}
      />
    </AppShell>
  );
}
