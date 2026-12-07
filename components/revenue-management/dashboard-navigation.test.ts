import { describe, expect, it } from "vitest";
import { resolveDashboardLocation, updateDashboardLocation } from "./dashboard-navigation";

describe("dashboard navigation", () => {
  it.each(["overview", "billing", "collection", "forecast", "customers", "companies", "aging"] as const)(
    "opens the %s tab",
    (view) => {
      expect(resolveDashboardLocation(view, null)).toEqual({ view, requestedSection: null });
    },
  );

  it.each([
    ["billing", "forecast", "forecast"],
    ["billing", "customers", "customers"],
    ["billing", "companies", "companies"],
    ["collection", "aging", "aging"],
  ] as const)("opens a legacy %s section as the %s tab", (oldView, section, view) => {
    expect(resolveDashboardLocation(oldView, section)).toEqual({ view, requestedSection: null });
  });

  it("keeps a saved forecast link on Forecast", () => {
    expect(resolveDashboardLocation("forecast", "billing").view).toBe("forecast");
    expect(resolveDashboardLocation("customers", null).view).toBe("customers");
    expect(resolveDashboardLocation("companies", null).view).toBe("companies");
    expect(resolveDashboardLocation("aging", null).view).toBe("aging");
  });

  it("preserves filters and writes the selected tab without a section", () => {
    const params = updateDashboardLocation(
      "tab=revenue&view=billing&section=forecast&year=2026&company=abc&month=3",
      "collection",
    );
    expect(params.get("view")).toBe("collection");
    expect(params.has("section")).toBe(false);
    expect(params.get("year")).toBe("2026");
    expect(params.get("company")).toBe("abc");
    expect(params.get("month")).toBe("3");

    const aging = updateDashboardLocation(params.toString(), "collection", "aging");
    expect(aging.get("view")).toBe("aging");
    expect(aging.has("section")).toBe(false);
  });
});
