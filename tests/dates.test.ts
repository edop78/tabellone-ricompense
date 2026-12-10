import { describe, expect, it } from "vitest";
import {
  addDaysToDateStr,
  formatMonthLabel,
  formatWeekRangeLabel,
  getMonthKeyForWeek,
  getWeekDays,
  normalizeToMonday,
  shiftWeek,
} from "../src/shared/dates.ts";

describe("dates utilities", () => {
  it("normalizes any day of the week to Monday", () => {
    expect(normalizeToMonday("2026-12-10")).toBe("2026-12-07"); // Giovedì -> Lunedì
    expect(normalizeToMonday("2026-12-07")).toBe("2026-12-07"); // Lunedì -> Lunedì
    expect(normalizeToMonday("2026-12-13")).toBe("2026-12-07"); // Domenica -> Lunedì
  });

  it("shifts weeks across month and year boundaries cleanly", () => {
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
    expect(shiftWeek("2027-01-04", -1)).toBe("2026-12-28");
  });

  it("returns 7 Italian days Monday through Sunday", () => {
    const days = getWeekDays("2026-12-07");
    expect(days).toHaveLength(7);
    expect(days[0].shortLabel).toBe("Lun");
    expect(days[6].shortLabel).toBe("Dom");
    expect(days[0].dateStr).toBe("2026-12-07");
    expect(days[6].dateStr).toBe("2026-12-13");
  });

  it("formats week range labels in Italian", () => {
    expect(formatWeekRangeLabel("2026-12-07")).toBe("7 dic – 13 dic 2026");
    expect(formatWeekRangeLabel("2026-12-28")).toBe("28 dic 2026 – 3 gen 2027");
  });

  it("computes ISO month keys and Italian month labels", () => {
    expect(addDaysToDateStr("2026-12-07", 3)).toBe("2026-12-10");
    expect(getMonthKeyForWeek("2026-11-30")).toBe("2026-12"); // Thursday is Dec 3
    expect(formatMonthLabel("2026-12")).toBe("Dicembre 2026");
  });
});
