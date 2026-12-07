"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getUpcomingPoRenewals } from "@/lib/actions/po-renewals";
import { ChartCard } from "./chart-card";

function displayDate(value: string | null) {
  return value ? value.split("-").reverse().join("/") : "—";
}

const columns = [
  { label: "PO number", className: "w-[14%]" },
  { label: "Customer", className: "w-[16%]" },
  { label: "Company", className: "w-[16%]" },
  { label: "Owner", className: "w-[12%]" },
  { label: "Start", className: "w-[11%]", title: "Start date" },
  { label: "End", className: "w-[11%]", title: "End date" },
  { label: "Days", className: "w-[10%]", title: "Days left" },
  { label: "Amount", className: "w-[10%] text-right", title: "PO amount" },
];

export function PoRenewalTable() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["upcoming-po-renewals"],
    queryFn: getUpcomingPoRenewals,
    refetchInterval: 5 * 60 * 1000,
  });
  const orders = data ?? [];

  return (
    <ChartCard
      className="h-full xl:col-span-2"
      title="PO renewal details"
      description="Live purchase orders ending within 30 days, independent of dashboard filters."
      filename="po-renewal-details.csv"
      rows={orders.map((order) => ({
        "PO number": order.poNumber,
        Customer: order.customer,
        Company: order.company,
        Owner: order.owner,
        "Start date": displayDate(order.startDate),
        "End date": displayDate(order.endDate),
        "Days left": order.daysLeft,
        "PO amount": order.amount ?? "—",
      }))}
      error={isError ? "PO renewals could not be loaded." : null}
    >
      {isPending || orders.length === 0 ? (
        <p className="flex h-full min-h-56 items-center justify-center px-3 text-center text-sm text-[#667085]">
          {isPending ? "Loading PO renewals..." : "No live purchase orders are ending within 30 days."}
        </p>
      ) : (
        <div className="h-full min-h-56 overflow-auto">
          <table className="w-full table-fixed border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-[#F8FAFC] text-[10px] uppercase tracking-wide text-[#64748B]">
              <tr>
                {columns.map((column) => (
                  <th key={column.label} scope="col" title={column.title ?? column.label} className={`px-2 py-2.5 font-semibold ${column.className}`}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F8]">
              {orders.map((order) => (
                <tr key={order.id} className="text-[#17365D]">
                  <td className="truncate px-2 py-2.5 font-medium" title={order.poNumber}>
                    <Link className="hover:text-[#1976D2] hover:underline" href={`/admin/revenue/view/${order.id}`}>{order.poNumber}</Link>
                  </td>
                  <td className="truncate px-2 py-2.5" title={order.customer}>{order.customer}</td>
                  <td className="truncate px-2 py-2.5" title={order.company}>{order.company}</td>
                  <td className="truncate px-2 py-2.5" title={order.owner}>{order.owner}</td>
                  <td className="whitespace-nowrap px-2 py-2.5">{displayDate(order.startDate)}</td>
                  <td className="whitespace-nowrap px-2 py-2.5">{displayDate(order.endDate)}</td>
                  <td className="whitespace-nowrap px-2 py-2.5">{order.daysLeft === 0 ? "Today" : `${order.daysLeft}d`}</td>
                  <td className="truncate px-2 py-2.5 text-right font-mono tabular-nums">
                    {order.amount == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(order.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
}
