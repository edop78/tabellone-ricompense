import { Eye, Lock, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CHILD_COLORS } from "../../shared/constants.ts";
import { getCurrentWeekStart } from "../../shared/dates.ts";
import type { PublicBoardResponse } from "../../shared/types.ts";
import { ConfettiBurst } from "../components/ConfettiBurst.tsx";
import { RewardsShowcase } from "../components/RewardsShowcase.tsx";
import { WeeklyBoardGrid } from "../components/WeeklyBoardGrid.tsx";
import { WeekNavigator } from "../components/WeekNavigator.tsx";
import { api, ApiError } from "../lib/api.ts";

interface PublicBoardPageProps {
  token: string;
  onNavigate: (path: string) => void;
}

export function PublicBoardPage({ token, onNavigate }: PublicBoardPageProps) {
  const [weekStart, setWeekStart] = useState<string>(() => getCurrentWeekStart());
  const [data, setData] = useState<PublicBoardResponse | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPublicBoard(token, weekStart);
      setData(res);
      setSelectedChildId((prev) => {
        if (prev && res.children.some((c) => c.child.id === prev)) return prev;
        return res.children[0]?.child.id ?? null;
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError("Questo link non è valido oppure è stato rigenerato dai genitori.");
      } else {
        setError(err instanceof Error ? err.message : "Errore durante il caricamento.");
      }
    } finally {
      setLoading(false);
    }
  }, [token, weekStart]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="rounded-3xl bg-white px-8 py-6 shadow-lg border border-slate-200 text-center">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto mb-2 animate-spin" />
          <p className="font-display font-bold text-slate-700">Caricamento tabellone...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 shadow-xl border border-slate-200 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Tabellone non trovato
          </h1>
          <p className="text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-extrabold cursor-pointer"
          >
            Torna alla pagina iniziale
          </button>
        </div>
      </div>
    );
  }

  const selectedSummary =
    data.children.find((c) => c.child.id === selectedChildId) ?? data.children[0] ?? null;

  useEffect(() => {
    if (!selectedSummary) return;
    const weekHit = selectedSummary.weekTotalStars >= selectedSummary.child.weeklyGoalStars;
    const monthHit = selectedSummary.monthTotalStars >= selectedSummary.child.monthlyGoalStars;
    if (weekHit || monthHit) {
      setConfettiKey((k) => k + 1);
    }
  }, [selectedSummary?.child.id, weekStart]);

  return (
    <div className="min-h-screen pb-14">
      <ConfettiBurst triggerKey={confettiKey} />
      {/* Top Header */}
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xl shadow-sm">
              ⭐
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                {data.familyName}
              </h1>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <Eye className="w-3.5 h-3.5" />
                Consultazione pubblica (sola lettura)
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <WeekNavigator weekStart={weekStart} onChange={setWeekStart} />
            <button
              type="button"
              onClick={() => void loadBoard()}
              title="Aggiorna"
              className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {data.children.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center shadow-sm border border-slate-200">
            <p className="font-display text-xl font-bold text-slate-800 mb-1">
              Nessun bambino ancora aggiunto
            </p>
            <p className="text-sm text-slate-500">
              I genitori possono aggiungere i profili e le attività dal pannello admin.
            </p>
          </div>
        ) : (
          <>
            {/* Child Selector Pills */}
            <div className="flex flex-wrap items-center gap-2.5">
              {data.children.map((summary) => {
                const active = selectedSummary?.child.id === summary.child.id;
                const colorMeta = CHILD_COLORS[summary.child.colorKey] ?? CHILD_COLORS.amber;
                return (
                  <button
                    key={summary.child.id}
                    type="button"
                    onClick={() => setSelectedChildId(summary.child.id)}
                    className={`rounded-2xl px-4 py-2.5 flex items-center gap-3 border-2 transition cursor-pointer ${
                      active
                        ? "bg-white shadow-md scale-[1.02]"
                        : "bg-white/70 border-slate-200 hover:bg-white"
                    }`}
                    style={active ? { borderColor: colorMeta.ring } : undefined}
                  >
                    <span className="text-2xl">{summary.child.avatar}</span>
                    <div className="text-left">
                      <div className="font-display font-bold text-slate-900 text-sm sm:text-base leading-tight">
                        {summary.child.name}
                      </div>
                      <div className="text-xs font-extrabold text-slate-500">
                        {summary.weekTotalStars}/{summary.child.weeklyGoalStars} ⭐ settimana ·{" "}
                        {summary.availableStars} ⭐ salvadanaio
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedSummary && (
              <WeeklyBoardGrid
                summary={selectedSummary}
                weekStart={weekStart}
                isAdmin={false}
              />
            )}

            <RewardsShowcase
              selectedChild={selectedSummary}
              rewards={data.rewards}
              recentRedemptions={data.recentRedemptions}
              recentGoalClaims={data.recentGoalClaims}
              isAdmin={false}
            />
          </>
        )}
      </main>
    </div>
  );
}
