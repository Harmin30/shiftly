"use client";

import { useState } from "react";
import { Reorder } from "framer-motion";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ContentArea } from "@/components/layout/content-area";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkJournalStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { normalizeDepartments, type DepartmentItem } from "@/lib/store/types";
import {
  User,
  Building2,
  Stethoscope,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  X,
  ChevronDown,
  ChevronUp,
  Terminal,
  Cpu,
  Mail,
  BadgeCheck,
} from "lucide-react";
import { PWAStatusCard } from "@/components/pwa/pwa-status-card";
import { NotificationSettings } from "@/components/pwa/notification-settings";
import { useNotificationStore } from "@/lib/pwa/notification-store";
import { useMounted } from "@/hooks/use-mounted";

export default function ProfilePage() {
  const mounted = useMounted();
  const { data, isHydrated, updatePreferences } = useWorkJournalStore();
  const { permission, isSwReady, subscription } = useNotificationStore();
  const { toast } = useToast();
  const isClientReady = mounted && isHydrated;

  // Single source of truth derived directly from store preferences
  const storeUserName = data.preferences?.userName || "";
  const storeHospital = data.preferences?.preferredHospital || "";
  const storeDepartments = normalizeDepartments(data.preferences?.departments);
  const storeRole = data.preferences?.role || "";
  const primaryDept = storeDepartments.find((d) => d.isPrimary)?.name || storeDepartments[0]?.name || "Emergency Medicine";

  // Form fields state for Edit Profile Sheet/Modal
  const [userName, setUserName] = useState("");
  const [hospital, setHospital] = useState("");
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [role, setRole] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Edit Profile Sheet/Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Open edit modal & pre-populate form from current store preferences
  const handleOpenEditModal = () => {
    setUserName(storeUserName);
    setHospital(storeHospital);
    setDepartments(storeDepartments);
    setRole(storeRole);
    setIsEditModalOpen(true);
  };

  // Department Management inside modal
  const [isAddDeptModalOpen, setIsAddDeptModalOpen] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editDeptName, setEditDeptName] = useState("");

  // Advanced Collapsible Diagnostics state
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);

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
    setIsAddDeptModalOpen(false);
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
      setIsEditModalOpen(false);
    } catch (err) {
      console.error(err);
      toast("Failed to update profile", { type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  // Derive Doctor Initials for Avatar
  const getInitials = (name: string) => {
    if (!name) return "DR";
    const parts = name.replace(/^Dr\.\s*/i, "").trim().split(" ");
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <AppShell>
      <PageHeader
        title="Profile & Settings"
        description="Manage your professional profile, notification preferences, and app settings."
      />

      <ContentArea>
        <div className="max-w-md md:max-w-xl mx-auto space-y-5 pb-24">
          
          {/* Card 1 — Doctor Profile Overview (Skeleton during SSR & hydration, real values post-hydration) */}
          <Card className="rounded-3xl border border-border/60 shadow-xs overflow-hidden">
            <CardContent className="p-6">
              {!isClientReady ? (
                /* Deterministic Skeleton Loader to prevent hydration mismatch */
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-muted/60 shrink-0" />
                    <div className="space-y-2">
                      <div className="h-5 w-36 rounded-lg bg-muted/60" />
                      <div className="h-4 w-48 rounded-lg bg-muted/40" />
                    </div>
                  </div>
                  <div className="h-9 w-24 rounded-xl bg-muted/50 shrink-0 self-stretch sm:self-auto" />
                </div>
              ) : (
                /* Hydrated Real Profile Card */
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  {/* Left: Avatar & Doctor Information */}
                  <div className="flex items-center gap-4">
                    {/* Doctor Avatar */}
                    <div className="relative shrink-0">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-primary/20 to-primary/40 border border-primary/30 flex items-center justify-center text-primary font-black text-xl shadow-md">
                        {getInitials(storeUserName)}
                      </div>
                      <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5 shadow-xs">
                        <BadgeCheck className="w-4 h-4 text-emerald-500" />
                      </div>
                    </div>

                    {/* Doctor Details */}
                    <div className="space-y-1">
                      <h2 className="text-lg font-black text-foreground leading-snug">
                        {storeUserName || "Doctor Profile"}
                      </h2>
                      
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-medium">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                          {storeHospital || "Hospital not set"}
                        </span>
                        <span className="text-border">•</span>
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <Stethoscope className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                          {primaryDept}
                        </span>
                      </div>

                      {storeRole && (
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1 pt-0.5">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span>{storeRole}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Quick Action — Edit Profile */}
                  <Button
                    onClick={handleOpenEditModal}
                    size="sm"
                    variant="outline"
                    className="rounded-xl text-xs font-semibold gap-1.5 shrink-0 self-stretch sm:self-auto cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-primary" />
                    Edit Profile
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card 2 — Notifications */}
          <NotificationSettings />

          {/* Card 3 — App & Offline */}
          <PWAStatusCard />

          {/* Advanced Section — Collapsed Developer & Diagnostics */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setIsDiagnosticsOpen(!isDiagnosticsOpen)}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-muted/20 border border-border/40 hover:bg-muted/40 transition-colors text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-500" />
                <span>Developer & Diagnostics</span>
              </div>
              {isDiagnosticsOpen ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>

            {isDiagnosticsOpen && (
              <div className="mt-3 p-4 rounded-2xl bg-muted/30 border border-border/40 space-y-3 text-xs animate-in slide-in-from-top-2 duration-200">
                <div className="font-bold text-foreground flex items-center gap-1.5 text-xs pb-1 border-b border-border/40">
                  <Cpu className="w-3.5 h-3.5 text-cyan-500" />
                  System Diagnostics Payload
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-muted-foreground font-mono text-[11px]">
                  <div className="p-2 rounded-xl bg-background border border-border/30">
                    <span className="font-semibold text-foreground block">Service Worker:</span>
                    {isSwReady ? "🟢 Active & Claimed" : "🔴 Unregistered"}
                  </div>

                  <div className="p-2 rounded-xl bg-background border border-border/30">
                    <span className="font-semibold text-foreground block">Browser Permission:</span>
                    {permission}
                  </div>

                  <div className="p-2 rounded-xl bg-background border border-border/30 col-span-1 sm:col-span-2">
                    <span className="font-semibold text-foreground block">Push Endpoint:</span>
                    <span className="truncate block opacity-80">
                      {subscription?.endpoint || "No active subscription endpoint"}
                    </span>
                  </div>

                  <div className="p-2 rounded-xl bg-background border border-border/30 col-span-1 sm:col-span-2">
                    <span className="font-semibold text-foreground block">Storage Engine:</span>
                    IndexedDB (Neon DB Hydrated Sync Engine)
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </ContentArea>

      {/* Edit Profile Modal / Bottom Sheet */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
          <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Edit Profile Information
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Doctor Name */}
              <div className="space-y-1.5">
                <label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" />
                  Doctor Name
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
                <label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  Primary Hospital / Clinic
                </label>
                <Input
                  type="text"
                  value={hospital}
                  onChange={(e) => setHospital(e.target.value)}
                  placeholder="e.g. St. Jude Medical Center"
                  className="min-h-[44px] rounded-xl text-sm"
                />
              </div>

              {/* Department Manager */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-primary" />
                    Departments
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddDeptModalOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Department
                  </button>
                </div>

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
                      className="flex items-center justify-between gap-2 p-2.5 bg-muted/30 rounded-xl border border-border/50"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="cursor-grab active:cursor-grabbing text-muted-foreground shrink-0 p-0.5">
                          <GripVertical className="h-3.5 w-3.5" />
                        </div>

                        {editingDeptId === dept.id ? (
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <Input
                              type="text"
                              value={editDeptName}
                              onChange={(e) => setEditDeptName(e.target.value)}
                              className="h-7 text-xs rounded-lg px-2"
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
                              className="h-7 px-2 text-xs rounded-lg bg-primary text-primary-foreground shrink-0"
                            >
                              Save
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="text-xs font-semibold text-foreground truncate">
                              {dept.name}
                            </span>
                            {dept.isPrimary ? (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary/10 text-primary shrink-0">
                                Primary
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetPrimary(dept.id)}
                                className="text-[10px] text-muted-foreground hover:text-primary cursor-pointer shrink-0 underline"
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
                            className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDept(dept.id)}
                            disabled={departments.length <= 1}
                            className="p-1 rounded text-muted-foreground hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              </div>

              {/* Role */}
              <div className="space-y-1.5 pt-1">
                <label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  Professional Role (Optional)
                </label>
                <Input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior Resident"
                  className="min-h-[44px] rounded-xl text-sm"
                />
              </div>

              {/* Save / Cancel Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditModalOpen(false)}
                  className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 px-5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer gap-1.5"
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Profile"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Department Inner Modal */}
      {isAddDeptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0">
          <div className="w-full max-w-sm bg-card rounded-3xl border border-border p-5 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-foreground">Add New Department</h4>
              <button
                type="button"
                onClick={() => {
                  setIsAddDeptModalOpen(false);
                  setNewDeptName("");
                }}
                className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <Input
              type="text"
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              placeholder="e.g. ICU, General Ward"
              className="min-h-[40px] rounded-xl text-sm"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddDepartment();
                }
              }}
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAddDeptModalOpen(false);
                  setNewDeptName("");
                }}
                className="h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleAddDepartment}
                disabled={!newDeptName.trim()}
                className="h-9 px-4 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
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
