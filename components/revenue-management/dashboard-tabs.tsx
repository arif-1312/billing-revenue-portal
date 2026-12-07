"use client";

import { cn } from "@/lib/utils";

export const DASHBOARD_VIEWS = [
  { id: "overview", label: "Overview" },
  { id: "billing", label: "Billing" },
  { id: "collection", label: "Collection" },
  { id: "forecast", label: "Forecast" },
  { id: "customers", label: "Customer Analysis" },
  { id: "companies", label: "Company-wise Billing" },
  { id: "aging", label: "Aging & Collections" },
] as const;

export type DashboardView = (typeof DASHBOARD_VIEWS)[number]["id"];

export function isDashboardView(value: string | null): value is DashboardView {
  return DASHBOARD_VIEWS.some((view) => view.id === value);
}

export function DashboardTabs({
  value,
  onChange,
}: {
  value: DashboardView;
  onChange: (value: DashboardView) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Management review sections"
      className="flex w-full min-w-0 gap-1 overflow-x-auto border-b border-border"
    >
      {DASHBOARD_VIEWS.map((view) => {
        const selected = view.id === value;
        return (
          <button
            key={view.id}
            type="button"
            role="tab"
            id={`tab-${view.id}`}
            aria-selected={selected}
            aria-controls={`panel-${view.id}`}
            tabIndex={selected ? 0 : -1}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              selected
                ? "border-primary font-semibold text-foreground"
                : "border-transparent font-medium text-muted-foreground hover:border-border hover:text-foreground",
            )}
            onClick={() => onChange(view.id)}
            onKeyDown={(event) => {
              const index = DASHBOARD_VIEWS.findIndex((item) => item.id === view.id);
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              const next =
                event.key === "ArrowRight"
                  ? DASHBOARD_VIEWS[(index + 1) % DASHBOARD_VIEWS.length]
                  : DASHBOARD_VIEWS[(index - 1 + DASHBOARD_VIEWS.length) % DASHBOARD_VIEWS.length];
              onChange(next.id);
              document.getElementById(`tab-${next.id}`)?.focus();
            }}
          >
            {view.label}
          </button>
        );
      })}
    </div>
  );
}
