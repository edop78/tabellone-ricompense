import { Award, Gift, History, Sparkles, Trophy } from "lucide-react";
import { useState } from "react";
import { formatMonthLabel, formatWeekRangeLabel } from "../../shared/dates.ts";
import type {
  ChildWeekSummary,
  GoalClaimItem,
  RewardItem,
  RewardRedemption,
} from "../../shared/types.ts";
import { IconBadge } from "./IconBadge.tsx";

interface RewardsShowcaseProps {
  selectedChild: ChildWeekSummary | null;
  rewards: RewardItem[];
  recentRedemptions: RewardRedemption[];
  recentGoalClaims?: GoalClaimItem[];
  isAdmin: boolean;
  onRedeem?: (reward: RewardItem) => void;
  onDeleteRedemption?: (redemptionId: string) => void;
}

export function RewardsShowcase({
  selectedChild,
  rewards,
  recentRedemptions,
  recentGoalClaims = [],
  isAdmin,
  onRedeem,
  onDeleteRedemption,
}: RewardsShowcaseProps) {
  const [historyTab, setHistoryTab] = useState<"redemptions" | "goals">("redemptions");
  const available = selectedChild?.availableStars ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Catalogo Premi */}
      <div className="lg:col-span-8 rounded-3xl bg-white p-5 shadow-sm border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Catalogo Premi Salvadanaio
              </h2>
              <p className="text-xs text-slate-500">
                {selectedChild
                  ? `${selectedChild.child.name} ha ${available} ⭐ disponibili da spendere`
                  : "Accumula stelle settimana dopo settimana per sbloccare i premi"}
              </p>
            </div>
          </div>
        </div>

        {rewards.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Nessun premio configurato nel catalogo.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rewards.map((reward) => {
              const canAfford = selectedChild ? available >= reward.costStars : false;
              const pct = selectedChild
                ? Math.min(100, Math.round((available / reward.costStars) * 100))
                : 0;

              return (
                <div
                  key={reward.id}
                  className={`rounded-2xl p-4 border transition ${
                    canAfford
                      ? "bg-amber-50/60 border-amber-300"
                      : "bg-slate-50/70 border-slate-200"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        canAfford
                          ? "bg-amber-400 text-amber-950"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      <IconBadge name={reward.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                          {reward.title}
                        </h3>
                        <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-extrabold text-amber-700 border border-amber-200 shrink-0">
                          {reward.costStars} ⭐
                        </span>
                      </div>
                      {reward.description && (
                        <p className="text-xs text-slate-500 mt-1">{reward.description}</p>
                      )}
                    </div>
                  </div>

                  {selectedChild && (
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex-1">
                        <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              canAfford ? "bg-emerald-500" : "bg-amber-400"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-[11px] font-bold text-slate-500 mt-1">
                          {canAfford
                            ? "Pronto da riscattare!"
                            : `Mancano ${reward.costStars - available} ⭐`}
                        </div>
                      </div>

                      {isAdmin && onRedeem && (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onRedeem(reward)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Riscatta
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Storico Premi Riscattati & Traguardi */}
      <div className="lg:col-span-4 rounded-3xl bg-white p-5 shadow-sm border border-slate-200 flex flex-col">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Storico Premi</h2>
            <p className="text-xs text-slate-500">Riscatti e traguardi raggiunti</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 mb-3">
          <button
            type="button"
            onClick={() => setHistoryTab("redemptions")}
            className={`rounded-lg py-1.5 text-xs font-extrabold cursor-pointer transition ${
              historyTab === "redemptions"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Salvadanaio ({recentRedemptions.length})
          </button>
          <button
            type="button"
            onClick={() => setHistoryTab("goals")}
            className={`rounded-lg py-1.5 text-xs font-extrabold cursor-pointer transition ${
              historyTab === "goals"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Traguardi ({recentGoalClaims.length})
          </button>
        </div>

        {historyTab === "redemptions" ? (
          recentRedemptions.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              Ancora nessun premio riscattato.
            </p>
          ) : (
            <ul className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
              {recentRedemptions.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-800 truncate">
                      {item.childName}: {item.rewardTitle}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      -{item.starsSpent} ⭐ ·{" "}
                      {new Date(item.redeemedAt).toLocaleDateString("it-IT", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </div>
                  </div>
                  {isAdmin && onDeleteRedemption && (
                    <button
                      type="button"
                      onClick={() => onDeleteRedemption(item.id)}
                      title="Annulla riscatto e restituisci stelle"
                      className="text-xs font-bold text-rose-600 hover:underline shrink-0 cursor-pointer"
                    >
                      Annulla
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )
        ) : recentGoalClaims.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            Ancora nessun traguardo settimanale o mensile consegnato.
          </p>
        ) : (
          <ul className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
            {recentGoalClaims.map((goal) => (
              <li
                key={goal.id}
                className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 flex items-start gap-2.5"
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    goal.type === "monthly"
                      ? "bg-violet-100 text-violet-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {goal.type === "monthly" ? (
                    <Award className="w-4 h-4" />
                  ) : (
                    <Trophy className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-800">
                      {goal.childName}: {goal.rewardText}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        goal.type === "monthly"
                          ? "bg-violet-100 text-violet-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {goal.type === "monthly" ? "Mensile" : "Settimanale"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {goal.goalStars} ⭐ ·{" "}
                    {goal.type === "monthly"
                      ? formatMonthLabel(goal.periodKey)
                      : formatWeekRangeLabel(goal.periodKey)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
