"use client";

import { X } from "lucide-react";

import { formatCount } from "@/lib/revenue-metrics";

export function FilterChips({
  chips,
  count,
  onReset,
}: {
  chips: Array<{ id: string; label: string; onRemove: () => void }>;
  count: number;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-accent px-2 py-1 text-xs font-medium text-accent-foreground hover:bg-secondary"
        >
          {chip.label}
          <X className="size-3" aria-hidden="true" />
          <span className="sr-only">Remove {chip.label}</span>
        </button>
      ))}
      <span className="ml-auto rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground" aria-live="polite">
        {formatCount(count)} records
      </span>
      <button
        type="button"
        onClick={onReset}
        className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-secondary"
      >
        Reset filters
      </button>
    </div>
  );
}
