import { isDashboardView, type DashboardView } from "./dashboard-tabs";

const dedicatedTabs = new Set<DashboardView>(["forecast", "customers", "companies", "aging"]);

export function resolveDashboardLocation(requested: string | null, section: string | null) {
  const legacySection = section && isDashboardView(section) && dedicatedTabs.has(section) ? section : null;
  const requestedView = isDashboardView(requested) ? requested : null;

  if (
    legacySection &&
    (requestedView == null || requestedView === "overview" || requestedView === "billing" || requestedView === "collection")
  ) {
    return { view: legacySection, requestedSection: null };
  }

  return {
    view: requestedView ?? "overview",
    requestedSection: legacySection ? null : section,
  };
}

export function updateDashboardLocation(search: string, view: DashboardView, section?: string) {
  const query = new URLSearchParams(search);
  const promoted = section && isDashboardView(section) && dedicatedTabs.has(section) ? section : view;
  query.set("view", promoted);
  query.delete("section");
  if (!query.get("tab")) query.set("tab", "revenue");
  return query;
}
