"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

export interface DeleteConfirmationSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => void;
  title?: string;
  itemCount?: number;
}

export function DeleteConfirmationSheet({
  isOpen,
  onClose,
  onConfirmDelete,
  title,
  itemCount = 1,
}: DeleteConfirmationSheetProps) {
  const displayTitle = title || (itemCount > 1 ? `Delete ${itemCount} Selected Shifts?` : "Delete Shift?");
  const description =
    itemCount > 1
      ? `This action cannot be undone. Are you sure you want to delete ${itemCount} selected shifts?`
      : "This action cannot be undone. Are you sure you want to permanently delete this shift?";

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} showCloseButton={false}>
      <div className="space-y-5 pb-6 pt-2 text-center max-w-sm mx-auto">
        <div className="h-14 w-14 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <Trash2 className="h-7 w-7" />
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-black text-foreground tracking-tight">{displayTitle}</h3>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed max-w-xs mx-auto">
            {description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-11 rounded-2xl font-bold text-xs cursor-pointer border-border/60"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={() => {
              onConfirmDelete();
              onClose();
            }}
            className="h-11 rounded-2xl font-bold bg-rose-600 hover:bg-rose-700 text-white text-xs shadow-sm cursor-pointer gap-1.5"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete Shift</span>
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
