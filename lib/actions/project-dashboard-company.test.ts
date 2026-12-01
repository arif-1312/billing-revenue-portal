import { beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermission, getActiveCompanyContext, findMany } = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  getActiveCompanyContext: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@/lib/rbac", () => ({ requirePermission }));
vi.mock("@/lib/company-context", () => ({ getActiveCompanyContext }));
vi.mock("@/lib/prisma", () => ({ prisma: { projectMonthlyPL: { findMany } } }));

import { getBillingDetailsByMonth, getCostDetailsByMonth } from "./project";

beforeEach(() => {
  vi.resetAllMocks();
  requirePermission.mockResolvedValue({ ok: true });
  findMany.mockResolvedValue([]);
});

describe("P&L dashboard company scope", () => {
  it.each(["company-a", "company-b"])("keeps %s scoped when drilldown filters are supplied", async (companyId) => {
    getActiveCompanyContext.mockResolvedValue({ companyId });
    const params = { month: 0, year: 2026, company: "other-company", project: "all" };
    const filters = { company: "other-company", startDate: new Date("2026-04-01") };

    await getBillingDetailsByMonth(params, filters);
    await getCostDetailsByMonth(params, filters);

    expect(findMany).toHaveBeenCalledTimes(2);
    for (const [query] of findMany.mock.calls) {
      expect(query.where.AND).toContainEqual({ project: { is: { companyId } } });
    }
  });
});
