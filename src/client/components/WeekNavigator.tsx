import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { formatWeekRangeLabel, getCurrentWeekStart, shiftWeek } from "../../shared/dates.ts";

interface WeekNavigatorProps {
  weekStart: string;
  onChange: (nextWeekStart: string) => void;
}

export function WeekNavigator({ weekStart, onChange }: WeekNavigatorProps) {
  const current = getCurrentWeekStart();
  const isCurrent = weekStart === current;

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-1.5 shadow-sm border border-slate-200">
      <button
        type="button"
        onClick={() => onChange(shiftWeek(weekStart, -1))}
        className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
        title="Settimana precedente"
      >
        <ChevronLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Prec.</span>
      </button>

      <div className="inline-flex items-center gap-2 px-2.5 py-1 text-xs sm:text-sm font-extrabold text-slate-800">
        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
        <span>{formatWeekRangeLabel(weekStart)}</span>
      </div>

      <button
        type="button"
        onClick={() => onChange(shiftWeek(weekStart, 1))}
        className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
        title="Settimana successiva"
      >
        <span className="hidden sm:inline">Succ.</span>
        <ChevronRight className="w-4 h-4" />
      </button>

      {!isCurrent && (
        <button
          type="button"
          onClick={() => onChange(current)}
          className="rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
        >
          Oggi
        </button>
      )}
    </div>
  );
}
