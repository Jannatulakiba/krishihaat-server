export type DateRange = "30d" | "6m" | "all";

export function parseDateRange(value: unknown): { range: DateRange; createdAtMatch: Record<string, unknown> } {
  const raw = String(value ?? "all");
  if (raw === "30d") {
    return { range: "30d", createdAtMatch: { createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } };
  }
  if (raw === "6m") {
    return { range: "6m", createdAtMatch: { createdAt: { $gte: new Date(Date.now() - 180 * 86400000) } } };
  }
  return { range: "all", createdAtMatch: {} };
}
