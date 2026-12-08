"use client";

import { useState } from "react";
import { Download, Table2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { FyBadge } from "./fy-badge";
import { downloadCsv } from "@/lib/revenue-metrics";

export function ChartCard({
  title,
  description,
  filename,
  rows,
  children,
  loading,
  error,
  empty,
  className,
  extra,
}: {
  title: string;
  description?: string;
  filename?: string;
  rows: Array<Record<string, string | number>>;
  children: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  className?: string;
  extra?: React.ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);

  return (
    <article className={cn("flex min-h-[18.5rem] w-full min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-none", className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
            <FyBadge />
          </div>
          {description ? <p className="mt-0.5 line-clamp-2 min-h-8 text-[11px] leading-4 text-muted-foreground">{description}</p> : <p className="mt-0.5 min-h-8" />}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {extra}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Export ${title} as CSV`}
            disabled={!rows.length}
            onClick={() => downloadCsv(filename ?? `${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}.csv`, rows)}
          >
            <Download />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Show ${title} as a table`}
            aria-pressed={asTable}
            onClick={() => setAsTable((value) => !value)}
          >
            <Table2 />
          </Button>
        </div>
      </div>
      {loading ? (
        <div className="h-full min-h-56 animate-pulse rounded-md bg-secondary motion-reduce:animate-none" />
      ) : error ? (
        <p className="py-10 text-center text-sm text-[#C5363C]">{error}</p>
      ) : empty ? (
        <p className="py-10 text-center text-sm text-[#667085]">No data for this selection.</p>
      ) : asTable ? (
          <div className="max-h-56 overflow-auto rounded-lg border border-border">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#f7f8fa]">
              <tr>
                {Object.keys(rows[0] ?? {}).map((header) => (
                  <th key={header} className="border-b border-[#e4e8ee] px-2 py-2 text-xs font-semibold text-[#667085]">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b border-[#f0f2f5]">
                  {Object.values(row).map((value, cell) => (
                    <td
                      key={cell}
                      className={`px-2 py-2 text-[#1c2430] ${typeof value === "number" ? "text-right font-mono tabular-nums" : ""}`}
                    >
                      {typeof value === "number"
                        ? new Intl.NumberFormat("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }).format(value)
                        : value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="min-h-0 flex-1">{children}</div>
      )}
    </article>
  );
}
