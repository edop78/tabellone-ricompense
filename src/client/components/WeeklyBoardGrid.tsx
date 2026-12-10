import { ArrowDown, ArrowUp, Award, CalendarDays, Plus, Sparkles, Trash2, Trophy } from "lucide-react";
import { CATEGORIES, CHILD_COLORS } from "../../shared/constants.ts";
import { formatMonthLabel, getWeekDays } from "../../shared/dates.ts";
import type { ChildWeekSummary } from "../../shared/types.ts";
import { IconBadge } from "./IconBadge.tsx";
import { StarToken } from "./StarToken.tsx";

interface WeeklyBoardGridProps {
  summary: ChildWeekSummary;
  weekStart: string;
  isAdmin: boolean;
  onToggleStar?: (boardTaskId: string, dayIndex: number) => void;
  onDeleteTask?: (boardTaskId: string) => void;
  onMoveTask?: (index: number, direction: -1 | 1) => void;
  onOpenAddTask?: () => void;
  onOpenBonusModal?: () => void;
  onDeleteBonus?: (bonusId: string) => void;
  onToggleWeeklyClaim?: (currentlyClaimed: boolean) => void;
  onToggleMonthlyClaim?: (currentlyClaimed: boolean) => void;
}

function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function WeeklyBoardGrid({
  summary,
  weekStart,
  isAdmin,
  onToggleStar,
  onDeleteTask,
  onMoveTask,
  onOpenAddTask,
  onOpenBonusModal,
  onDeleteBonus,
  onToggleWeeklyClaim,
  onToggleMonthlyClaim,
}: WeeklyBoardGridProps) {
  const days = getWeekDays(weekStart);
  const todayStr = getTodayDateStr();
  const {
    child,
    tasks,
    bonusStars,
    weekTotalStars,
    weeklyGoalClaimedAt,
    monthKey,
    monthTotalStars,
    monthlyGoalClaimedAt,
    availableStars,
  } = summary;
  const colorMeta = CHILD_COLORS[child.colorKey] ?? CHILD_COLORS.amber;
  const goalPct = Math.min(
    100,
    Math.round((weekTotalStars / Math.max(1, child.weeklyGoalStars)) * 100)
  );
  const goalReached = weekTotalStars >= child.weeklyGoalStars;
  const monthlyGoalPct = Math.min(
    100,
    Math.round((monthTotalStars / Math.max(1, child.monthlyGoalStars)) * 100)
  );
  const monthlyGoalReached = monthTotalStars >= child.monthlyGoalStars;

  const dailyCounts = days.map((d) =>
    tasks.reduce((acc, task) => acc + (task.earnedDays.includes(d.index) ? 1 : 0), 0)
  );

  return (
    <div className="rounded-3xl bg-gradient-to-b from-blue-600 via-blue-700 to-indigo-800 p-3 sm:p-5 shadow-xl border-4 border-blue-500/70">
      {/* Board Header: Nameplate + Weekly Goal Plaque + Salvadanaio */}
      <div className="mb-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Nameplate */}
        <div className="lg:col-span-4 rounded-2xl bg-white/95 px-4 py-3 shadow-md flex items-center gap-3 border-2 border-blue-200">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner shrink-0"
            style={{ backgroundColor: colorMeta.pillBg }}
          >
            {child.avatar}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Tabellone di
            </div>
            <div className="font-display text-xl font-bold text-slate-900 truncate">
              {child.name}
            </div>
          </div>
          <div
            className="rounded-xl px-3 py-1.5 text-center shrink-0 border"
            style={{
              backgroundColor: colorMeta.pillBg,
              color: colorMeta.pillText,
              borderColor: colorMeta.ring,
            }}
          >
            <div className="text-[10px] font-extrabold uppercase tracking-wide">Salvadanaio</div>
            <div className="font-display text-lg font-bold leading-tight">
              {availableStars} ⭐
            </div>
          </div>
        </div>

        {/* Weekly + Monthly Goal Plaques */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Yellow Weekly Goal & Reward Plaque */}
          <div className="rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-200 px-4 py-3 shadow-md border-2 border-amber-400 flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-900 shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900/75">
                    Obiettivo Settimanale
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold text-amber-950 leading-tight truncate">
                    {weekTotalStars} / {child.weeklyGoalStars} ⭐ — {child.weeklyRewardText}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {weeklyGoalClaimedAt ? (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => onToggleWeeklyClaim?.(true)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 text-white shadow-sm ${
                      isAdmin ? "hover:bg-emerald-700 cursor-pointer" : "cursor-default"
                    }`}
                    title={isAdmin ? "Clicca per annullare la consegna" : undefined}
                  >
                    <Award className="w-3.5 h-3.5" />
                    Consegnato!
                  </button>
                ) : goalReached ? (
                  isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onToggleWeeklyClaim?.(false)}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer animate-pulse"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Segna consegnato
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 text-white shadow-sm">
                      <Sparkles className="w-3.5 h-3.5" />
                      Raggiunto!
                    </span>
                  )
                ) : (
                  <span className="rounded-xl bg-white/75 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                    -{child.weeklyGoalStars - weekTotalStars} ⭐
                  </span>
                )}
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-amber-100/90 overflow-hidden border border-amber-400/60">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  goalReached ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          {/* Monthly Goal & Reward Plaque */}
          <div className="rounded-2xl bg-gradient-to-r from-violet-100 via-fuchsia-50 to-indigo-100 px-4 py-3 shadow-md border-2 border-violet-300 flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-violet-600/15 flex items-center justify-center text-violet-800 shrink-0">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-violet-800/80">
                    Premio Mensile · {formatMonthLabel(monthKey)}
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold text-violet-950 leading-tight truncate">
                    {monthTotalStars} / {child.monthlyGoalStars} ⭐ — {child.monthlyRewardText}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {monthlyGoalClaimedAt ? (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => onToggleMonthlyClaim?.(true)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 text-white shadow-sm ${
                      isAdmin ? "hover:bg-emerald-700 cursor-pointer" : "cursor-default"
                    }`}
                    title={isAdmin ? "Clicca per annullare la consegna" : undefined}
                  >
                    <Award className="w-3.5 h-3.5" />
                    Consegnato!
                  </button>
                ) : monthlyGoalReached ? (
                  isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onToggleMonthlyClaim?.(false)}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer animate-pulse"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Segna consegnato
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold bg-emerald-600 text-white shadow-sm">
                      <Sparkles className="w-3.5 h-3.5" />
                      Raggiunto!
                    </span>
                  )
                ) : (
                  <span className="rounded-xl bg-white/85 px-2.5 py-1 text-[11px] font-extrabold text-violet-900">
                    -{child.monthlyGoalStars - monthTotalStars} ⭐
                  </span>
                )}
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-violet-200/70 overflow-hidden border border-violet-300">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  monthlyGoalReached ? "bg-emerald-500" : "bg-violet-600"
                }`}
                style={{ width: `${monthlyGoalPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Magnetic Whiteboard Grid */}
      <div className="rounded-2xl bg-white shadow-inner border-2 border-blue-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse">
            <thead>
              <tr className="bg-slate-100/90 border-b-2 border-slate-200">
                <th className="text-left px-4 py-3 font-display text-sm sm:text-base font-bold text-slate-700 w-[280px]">
                  Attività da svolgere
                </th>
                {days.map((d) => {
                  const isToday = d.dateStr === todayStr;
                  return (
                    <th
                      key={d.index}
                      className={`px-1.5 py-2.5 text-center w-[72px] ${
                        isToday ? "bg-sky-100/80" : ""
                      }`}
                    >
                      <div
                        className={`font-display text-xs sm:text-sm font-bold ${
                          isToday ? "text-blue-700" : "text-slate-700"
                        }`}
                      >
                        {d.shortLabel}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          isToday ? "text-blue-600" : "text-slate-400"
                        }`}
                      >
                        {d.formattedDate}
                      </div>
                    </th>
                  );
                })}
                <th className="px-3 py-2.5 text-center font-display text-xs sm:text-sm font-bold text-slate-700 w-[68px]">
                  Tot.
                </th>
                {isAdmin && (
                  <th className="px-2 py-2.5 text-center font-display text-xs font-bold text-slate-500 w-[86px]">
                    Azioni
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {tasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 10 : 9}
                    className="px-6 py-10 text-center text-slate-500"
                  >
                    <p className="font-semibold mb-2">
                      Nessuna attività ancora su questo tabellone per questa settimana.
                    </p>
                    {isAdmin && onOpenAddTask && (
                      <button
                        type="button"
                        onClick={onOpenAddTask}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-sm font-bold shadow-sm cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Scegli attività dalla libreria
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                tasks.map((task, idx) => {
                  const cat = CATEGORIES[task.category] ?? CATEGORIES.domestico;
                  return (
                    <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Colored Magnet Tile */}
                      <td className="px-3 py-2">
                        <div
                          className="rounded-xl px-3 py-2 text-white shadow-sm flex items-center gap-2.5 border border-black/10"
                          style={{ backgroundColor: cat.tileBg }}
                        >
                          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                            <IconBadge name={task.icon} className="w-4 h-4 text-white" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-bold leading-snug">
                              {task.title}
                            </div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/75">
                              {cat.shortLabel}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 7 Days Star Slots */}
                      {days.map((d) => {
                        const earned = task.earnedDays.includes(d.index);
                        const isToday = d.dateStr === todayStr;
                        return (
                          <td
                            key={d.index}
                            className={`px-1 py-2 text-center ${
                              isToday ? "bg-sky-50/60" : ""
                            }`}
                          >
                            {isAdmin ? (
                              <button
                                type="button"
                                onClick={() => onToggleStar?.(task.id, d.index)}
                                aria-label={`${task.title} - ${d.fullLabel}: ${
                                  earned ? "stella assegnata" : "assegna stella"
                                }`}
                                className="group mx-auto w-11 h-11 rounded-xl flex items-center justify-center hover:bg-slate-100 active:scale-95 transition cursor-pointer"
                              >
                                <StarToken
                                  earned={earned}
                                  colorKey={child.colorKey}
                                  interactive
                                />
                              </button>
                            ) : (
                              <div className="mx-auto w-11 h-11 rounded-xl flex items-center justify-center">
                                <StarToken earned={earned} colorKey={child.colorKey} />
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* Row Total */}
                      <td className="px-2 py-2 text-center">
                        <span className="inline-flex items-center justify-center min-w-[34px] h-8 rounded-lg bg-slate-100 font-display font-bold text-sm text-slate-700">
                          {task.earnedDays.length}
                        </span>
                      </td>

                      {/* Admin Row Actions */}
                      {isAdmin && (
                        <td className="px-2 py-2 text-center">
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0 || tasks[idx - 1].category !== task.category}
                              onClick={() => onMoveTask?.(idx, -1)}
                              title="Sposta su nella categoria"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={
                                idx === tasks.length - 1 ||
                                tasks[idx + 1].category !== task.category
                              }
                              onClick={() => onMoveTask?.(idx, 1)}
                              title="Sposta giù nella categoria"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask?.(task.id)}
                              title="Rimuovi dal tabellone"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Daily Totals Footer */}
            {tasks.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td className="px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Stelle giornaliere
                  </td>
                  {dailyCounts.map((cnt, i) => (
                    <td key={i} className="px-1 py-2.5 text-center">
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-white border border-slate-200 text-xs font-extrabold text-slate-700">
                        {cnt}
                      </span>
                    </td>
                  ))}
                  <td className="px-2 py-2.5 text-center font-display text-base font-bold text-blue-700">
                    {summary.weekGridStars}
                  </td>
                  {isAdmin && <td />}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Board Bottom Bar: Add Task + Bonus Stars */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && onOpenAddTask && (
            <button
              type="button"
              onClick={onOpenAddTask}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-blue-800 hover:bg-sky-50 px-3.5 py-2 text-sm font-extrabold shadow-sm cursor-pointer transition"
            >
              <Plus className="w-4 h-4" />
              Aggiungi attività ({tasks.length})
            </button>
          )}
          {isAdmin && onOpenBonusModal && (
            <button
              type="button"
              onClick={onOpenBonusModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 px-3.5 py-2 text-sm font-extrabold shadow-sm cursor-pointer transition"
            >
              <Sparkles className="w-4 h-4" />
              + Stella Bonus
            </button>
          )}
        </div>

        {/* Bonus stars chips */}
        {bonusStars.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {bonusStars.map((b) => (
              <span
                key={b.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300/95 text-amber-950 px-3 py-1 text-xs font-extrabold shadow-sm"
              >
                +{b.stars} ⭐ {b.reason}
                {isAdmin && onDeleteBonus && (
                  <button
                    type="button"
                    onClick={() => onDeleteBonus(b.id)}
                    title="Rimuovi stella bonus"
                    className="ml-1 text-amber-900/70 hover:text-rose-700 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
