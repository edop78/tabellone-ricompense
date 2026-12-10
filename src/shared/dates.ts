const DAY_SHORT = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"] as const;
const DAY_FULL = [
  "Lunedì",
  "Martedì",
  "Mercoledì",
  "Giovedì",
  "Venerdì",
  "Sabato",
  "Domenica",
] as const;

const MONTH_SHORT = [
  "gen",
  "feb",
  "mar",
  "apr",
  "mag",
  "giu",
  "lug",
  "ago",
  "set",
  "ott",
  "nov",
  "dic",
] as const;

function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error(`Formato data non valido: ${dateStr}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function formatUtcNoonDate(utcMs: number): string {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function normalizeToMonday(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dow = utc.getUTCDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return formatUtcNoonDate(utc.getTime());
}

export function getCurrentWeekStart(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return normalizeToMonday(`${y}-${m}-${d}`);
}

export function shiftWeek(weekStart: string, deltaWeeks: number): string {
  const { year, month, day } = parseDateParts(normalizeToMonday(weekStart));
  const utc = new Date(Date.UTC(year, month - 1, day + deltaWeeks * 7, 12, 0, 0));
  return formatUtcNoonDate(utc.getTime());
}

export interface WeekDayInfo {
  index: number;
  shortLabel: string;
  fullLabel: string;
  dateStr: string;
  dayNumber: number;
  formattedDate: string;
}

export function getWeekDays(weekStart: string): WeekDayInfo[] {
  const monday = normalizeToMonday(weekStart);
  const { year, month, day } = parseDateParts(monday);
  return Array.from({ length: 7 }, (_, index) => {
    const utc = new Date(Date.UTC(year, month - 1, day + index, 12, 0, 0));
    const dNum = utc.getUTCDate();
    const mIdx = utc.getUTCMonth();
    return {
      index,
      shortLabel: DAY_SHORT[index],
      fullLabel: DAY_FULL[index],
      dateStr: formatUtcNoonDate(utc.getTime()),
      dayNumber: dNum,
      formattedDate: `${dNum} ${MONTH_SHORT[mIdx]}`,
    };
  });
}

export function formatWeekRangeLabel(weekStart: string): string {
  const days = getWeekDays(weekStart);
  const first = days[0];
  const last = days[6];
  const firstYear = first.dateStr.slice(0, 4);
  const lastYear = last.dateStr.slice(0, 4);
  if (firstYear === lastYear) {
    return `${first.formattedDate} – ${last.formattedDate} ${lastYear}`;
  }
  return `${first.formattedDate} ${firstYear} – ${last.formattedDate} ${lastYear}`;
}

const MONTH_FULL = [
  "Gennaio",
  "Febbraio",
  "Marzo",
  "Aprile",
  "Maggio",
  "Giugno",
  "Luglio",
  "Agosto",
  "Settembre",
  "Ottobre",
  "Novembre",
  "Dicembre",
] as const;

export function addDaysToDateStr(dateStr: string, days: number): string {
  const { year, month, day } = parseDateParts(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return formatUtcNoonDate(utc.getTime());
}

/** ISO-8601 month (YYYY-MM) determined by the Thursday of the given week */
export function getMonthKeyForWeek(weekStart: string): string {
  const thursday = addDaysToDateStr(normalizeToMonday(weekStart), 3);
  return thursday.slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const monthIdx = Number(match[2]) - 1;
  return `${MONTH_FULL[monthIdx] ?? match[2]} ${match[1]}`;
}
