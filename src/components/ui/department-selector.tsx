"use client";

import { useState, useRef, useEffect } from "react";
import type { DepartmentItem } from "@/lib/store/types";
import { Stethoscope, ChevronDown, Check, Search, AlertCircle } from "lucide-react";
import { Input } from "./input";

export interface DepartmentSelectorProps {
  departments?: DepartmentItem[];
  value: string;
  onChange: (deptName: string) => void;
  disabled?: boolean;
  error?: string;
  label?: string;
}

export function DepartmentSelector({
  departments = [],
  value,
  onChange,
  disabled = false,
  error,
  label = "Department / Unit",
}: DepartmentSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const isSingleDepartment = departments.length === 1;
  const isEmpty = departments.length === 0;

  // Click outside listener to close dropdown automatically
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        setOpenUpward(spaceBelow < 260);
      }
      setIsOpen(true);
    }
  };

  const handleSelect = (name: string) => {
    onChange(name);
    setIsOpen(false);
    setSearchQuery("");
  };

  const filteredDepartments = departments.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-1 relative" ref={containerRef}>
      {label && (
        <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          <Stethoscope className="h-3.5 w-3.5 text-primary" />
          <span>{label}</span>
        </label>
      )}

      {isEmpty ? (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>No departments found. Please add at least one department from your Profile.</span>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || isSingleDepartment}
          onClick={handleToggle}
          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors ${
            disabled || isSingleDepartment
              ? "bg-muted/30 border-border/50 text-foreground cursor-default"
              : "bg-background border-border hover:bg-muted/40 cursor-pointer"
          } ${error ? "border-rose-500" : ""}`}
        >
          <div className="flex items-center gap-2 truncate">
            <Stethoscope className="h-4 w-4 text-primary shrink-0" />
            <span className="truncate">{value || "Select Department"}</span>
          </div>

          {!isSingleDepartment && !disabled && (
            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform duration-200 shrink-0 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          )}
        </button>
      )}

      {error && <p className="text-[11px] font-semibold text-rose-500">{error}</p>}

      {/* Dropdown Popup Menu with Viewport Collision Handling */}
      {isOpen && !isEmpty && !isSingleDepartment && (
        <div
          className={`absolute left-0 right-0 z-50 bg-card/95 backdrop-blur-md rounded-2xl border border-border/80 shadow-2xl p-2 space-y-1 animate-in fade-in-0 max-h-60 overflow-y-auto ${
            openUpward ? "bottom-full mb-1.5 slide-in-from-bottom-2" : "top-full mt-1.5 slide-in-from-top-2"
          }`}
        >
          {departments.length > 8 && (
            <div className="p-1 pb-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-3 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search departments..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-xs rounded-lg"
                  autoFocus
                />
              </div>
            </div>
          )}

          {filteredDepartments.length === 0 ? (
            <div className="p-3 text-xs text-center text-muted-foreground font-medium">
              No matching departments
            </div>
          ) : (
            filteredDepartments.map((dept) => {
              const isSelected = value === dept.name;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => handleSelect(dept.name)}
                  className={`w-full p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer text-left ${
                    isSelected
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted/60 text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate">{dept.name}</span>
                    {dept.isPrimary && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary/20 text-primary shrink-0">
                        Primary
                      </span>
                    )}
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
