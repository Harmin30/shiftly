"use client";

import { useState } from "react";
import { Reorder } from "framer-motion";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ContentArea } from "@/components/layout/content-area";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkJournalStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { normalizeDepartments, type DepartmentItem } from "@/lib/store/types";
import {
  User,
  Building2,
  Stethoscope,
  Database,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  X,
} from "lucide-react";
import { PWAStatusCard } from "@/components/pwa/pwa-status-card";
import { NotificationSettings } from "@/components/pwa/notification-settings";


export default function ProfilePage() {
  const { data, updatePreferences } = useWorkJournalStore();
  const { toast } = useToast();

  const [userName, setUserName] = useState(data.preferences?.userName || "");
  const [hospital, setHospital] = useState(data.preferences?.preferredHospital || "");
  const [departments, setDepartments] = useState<DepartmentItem[]>(() =>
    normalizeDepartments(data.preferences?.departments)
  );
  const [role, setRole] = useState(data.preferences?.role || "");
  const [isSaving, setIsSaving] = useState(false);

  // Department Management State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editDeptName, setEditDeptName] = useState("");

  const [prevPreferences, setPrevPreferences] = useState(data.preferences);
  if (data.preferences !== prevPreferences) {
    setPrevPreferences(data.preferences);
    setUserName(data.preferences?.userName || "");
    setHospital(data.preferences?.preferredHospital || "");
    setDepartments(normalizeDepartments(data.preferences?.departments));
    setRole(data.preferences?.role || "");
  }

  const handleSetPrimary = (id: string) => {
    setDepartments((prev) =>
      prev.map((d) => ({
        ...d,
        isPrimary: d.id === id,
      }))
    );
  };

  const handleDeleteDept = (id: string) => {
    if (departments.length <= 1) return;
    setDepartments((prev) => {
      const isDeletingPrimary = prev.find((d) => d.id === id)?.isPrimary;
      const filtered = prev.filter((d) => d.id !== id);
      if (isDeletingPrimary && filtered.length > 0) {
        filtered[0] = { ...filtered[0], isPrimary: true };
      }
      return filtered;
    });
  };

  const handleAddDepartment = () => {
    const name = newDeptName.trim();
    if (!name) return;
    setDepartments((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name,
        isPrimary: prev.length === 0,
      },
    ]);
    setNewDeptName("");
    setIsAddModalOpen(false);
  };

  const handleSaveEditDept = (id: string) => {
    const name = editDeptName.trim();
    if (!name) {
      setEditingDeptId(null);
      return;
    }
    setDepartments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, name } : d))
    );
    setEditingDeptId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const normalized = normalizeDepartments(departments);

    const updated = {
      ...data.preferences,
      userName: userName.trim(),
      preferredHospital: hospital.trim(),
      departments: normalized,
      primaryDepartmentId: normalized.find((d) => d.isPrimary)?.id,
      role: role.trim(),
    };

    try {
      await updatePreferences(updated);
      toast("Profile updated");
    } catch (err) {
      console.error(err);
      toast("Failed to update profile", { type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Doctor Profile"
        description="Set your hospital and departments once. They auto-fill for every shift."
      />

      <ContentArea>
        <div className="max-w-md md:max-w-2xl mx-auto space-y-6 pb-24">
          {/* Profile Form Card */}
          <Card className="rounded-3xl border border-border/60 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold">Doctor Profile</CardTitle>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                  <Database className="h-3.5 w-3.5" /> DB Powered
                </span>
              </div>
              <CardDescription className="text-xs">
                Set your hospital and departments once. They auto-fill for every shift.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Doctor Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" />
                    <span>Doctor Name</span>
                  </label>
                  <Input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="e.g. Dr. Alex Morgan"
                    className="min-h-[44px] rounded-xl text-sm"
                  />
                </div>

                {/* Primary Hospital */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    <span>Primary Hospital / Clinic</span>
                  </label>
                  <Input
                    type="text"
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                    placeholder="e.g. St. Jude Medical Center"
                    className="min-h-[44px] rounded-xl text-sm"
                  />
                </div>

                {/* Departments Manager */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5 text-primary" />
                      <span>Departments</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Department</span>
                    </button>
                  </div>

                  {/* Reorderable Department List */}
                  <Reorder.Group
                    axis="y"
                    values={departments}
                    onReorder={setDepartments}
                    className="space-y-2"
                  >
                    {departments.map((dept) => (
                      <Reorder.Item
                        key={dept.id}
                        value={dept}
                        className="flex items-center justify-between gap-2 p-3 bg-muted/40 hover:bg-muted/60 rounded-2xl border border-border/60 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div
                            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none p-1 shrink-0"
                            title="Drag to reorder"
                          >
                            <GripVertical className="h-4 w-4" />
                          </div>

                          {editingDeptId === dept.id ? (
                            <div className="flex items-center gap-1.5 flex-1 min-w-0">
                              <Input
                                type="text"
                                value={editDeptName}
                                onChange={(e) => setEditDeptName(e.target.value)}
                                className="h-8 text-xs rounded-lg px-2"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleSaveEditDept(dept.id);
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleSaveEditDept(dept.id)}
                                className="h-8 px-2.5 text-xs rounded-lg bg-primary text-primary-foreground shrink-0"
                              >
                                Save
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingDeptId(null)}
                                className="h-8 px-2 text-xs rounded-lg shrink-0"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="text-sm font-semibold text-foreground truncate">
                                {dept.name}
                              </span>
                              {dept.isPrimary ? (
                                <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                                  Primary
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimary(dept.id)}
                                  className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer shrink-0 underline-offset-2 hover:underline"
                                >
                                  Set Primary
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {editingDeptId !== dept.id && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDeptId(dept.id);
                                setEditDeptName(dept.name);
                              }}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                              title="Edit department"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDept(dept.id)}
                              disabled={departments.length <= 1}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground transition-colors cursor-pointer"
                              title={
                                departments.length <= 1
                                  ? "Cannot delete final remaining department"
                                  : "Delete department"
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </Reorder.Item>
                    ))}
                  </Reorder.Group>
                </div>

                {/* Professional Role */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Professional Role (Optional)</span>
                  </label>
                  <Input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Senior Resident"
                    className="min-h-[44px] rounded-xl text-sm"
                  />
                </div>

                {/* Submit Button */}
                <div className="pt-3">
                  <Button
                    type="submit"
                    disabled={isSaving}
                    className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Profile</span>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Native PWA Notifications Section */}
          <NotificationSettings />

          {/* PWA & Storage System Diagnostics Card */}
          <PWAStatusCard />

        </div>
      </ContentArea>

      {/* Add Department Bottom Sheet / Dialog */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
          <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-4 shadow-2xl animate-in slide-in-from-bottom-10">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Add Department</h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setNewDeptName("");
                }}
                className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">
                Department Name
              </label>
              <Input
                type="text"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="e.g. ICU, General Ward, OT"
                className="min-h-[44px] rounded-xl text-sm"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddDepartment();
                  }
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setNewDeptName("");
                }}
                className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleAddDepartment}
                disabled={!newDeptName.trim()}
                className="h-10 px-5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                Add
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
