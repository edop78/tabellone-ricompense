import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  LayoutGrid,
  ListChecks,
  LogOut,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CHILD_COLORS } from "../../shared/constants.ts";
import { getCurrentWeekStart } from "../../shared/dates.ts";
import type {
  Activity,
  AdminBoardResponse,
  CategoryKey,
  ChildColorKey,
  ChildProfile,
  ParentUser,
} from "../../shared/types.ts";
import { ActivityPickerModal } from "../components/ActivityPickerModal.tsx";
import { AdminActivitiesTab } from "../components/AdminActivitiesTab.tsx";
import { AdminAuthGate } from "../components/AdminAuthGate.tsx";
import { AdminRewardsTab } from "../components/AdminRewardsTab.tsx";
import { AdminSettingsTab } from "../components/AdminSettingsTab.tsx";
import { ChildFormModal } from "../components/ChildFormModal.tsx";
import { ConfettiBurst } from "../components/ConfettiBurst.tsx";
import { WeeklyBoardGrid } from "../components/WeeklyBoardGrid.tsx";
import { WeekNavigator } from "../components/WeekNavigator.tsx";
import { api } from "../lib/api.ts";

type AdminTab = "board" | "activities" | "rewards" | "settings";

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [currentParent, setCurrentParent] = useState<ParentUser | null>(null);

  const [tab, setTab] = useState<AdminTab>("board");
  const [weekStart, setWeekStart] = useState<string>(() => getCurrentWeekStart());
  const [data, setData] = useState<AdminBoardResponse | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  // Modals
  const [pickerOpen, setPickerOpen] = useState(false);
  const [childModalOpen, setChildModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);
  const [bonusModalOpen, setBonusModalOpen] = useState(false);
  const [bonusStarsCount, setBonusStarsCount] = useState(1);
  const [bonusReason, setBonusReason] = useState("");

  const checkAuth = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setInitialized(status.initialized);
      setCurrentParent(status.parent);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  const loadAdminBoard = useCallback(async () => {
    if (!currentParent) return;
    setLoading(true);
    try {
      const res = await api.getAdminBoard(weekStart);
      setData(res);
      setSelectedChildId((prev) => {
        if (prev && res.children.some((c) => c.child.id === prev)) return prev;
        return res.children[0]?.child.id ?? null;
      });
    } finally {
      setLoading(false);
    }
  }, [currentParent, weekStart]);

  useEffect(() => {
    void loadAdminBoard();
  }, [loadAdminBoard]);

  async function handleLogout() {
    await api.logout();
    setCurrentParent(null);
    setData(null);
  }

  async function handleCopyPublicLink() {
    if (!data?.publicToken) return;
    await navigator.clipboard.writeText(`${window.location.origin}/v/${data.publicToken}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  // Optimistic toggle star
  async function handleToggleStar(boardTaskId: string, dayIndex: number) {
    if (!data) return;

    const prevData = data;
    const nextChildren = data.children.map((summary) => {
      let delta = 0;
      const nextTasks = summary.tasks.map((task) => {
        if (task.id !== boardTaskId) return task;
        const exists = task.earnedDays.includes(dayIndex);
        delta = exists ? -1 : 1;
        const nextDays = exists
          ? task.earnedDays.filter((d) => d !== dayIndex)
          : [...task.earnedDays, dayIndex].sort((a, b) => a - b);
        return { ...task, earnedDays: nextDays };
      });
      if (delta === 0) return summary;
      const totalEarned = Math.max(0, summary.totalEarnedStars + delta);
      const nextWeekTotal = Math.max(0, summary.weekTotalStars + delta);
      const nextMonthTotal = Math.max(0, summary.monthTotalStars + delta);
      if (
        (delta > 0 &&
          summary.weekTotalStars < summary.child.weeklyGoalStars &&
          nextWeekTotal >= summary.child.weeklyGoalStars) ||
        (delta > 0 &&
          summary.monthTotalStars < summary.child.monthlyGoalStars &&
          nextMonthTotal >= summary.child.monthlyGoalStars)
      ) {
        setConfettiKey((k) => k + 1);
      }
      return {
        ...summary,
        tasks: nextTasks,
        weekGridStars: Math.max(0, summary.weekGridStars + delta),
        weekTotalStars: nextWeekTotal,
        monthTotalStars: nextMonthTotal,
        totalEarnedStars: totalEarned,
        availableStars: Math.max(0, totalEarned - summary.totalSpentStars),
      };
    });

    setData({ ...data, children: nextChildren });

    try {
      await api.toggleStar(boardTaskId, dayIndex);
    } catch {
      setData(prevData);
    }
  }

  async function handleDeleteTask(boardTaskId: string) {
    await api.deleteBoardTask(boardTaskId);
    await loadAdminBoard();
  }

  async function handleMoveTask(index: number, direction: -1 | 1) {
    if (!selectedSummary) return;
    const tasks = [...selectedSummary.tasks];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= tasks.length) return;
    const [moved] = tasks.splice(index, 1);
    tasks.splice(targetIdx, 0, moved);
    await api.reorderBoardTasks(tasks.map((t) => t.id));
    await loadAdminBoard();
  }

  async function handleSelectActivity(activity: Activity) {
    if (!selectedSummary) return;
    await api.addBoardTask({
      childId: selectedSummary.child.id,
      weekStart,
      activityId: activity.id,
    });
    await loadAdminBoard();
  }

  async function handleCreateCustomAndAdd(payload: {
    title: string;
    category: CategoryKey;
    icon: string;
  }) {
    if (!selectedSummary) return;
    const created = await api.createActivity(payload);
    await api.addBoardTask({
      childId: selectedSummary.child.id,
      weekStart,
      activityId: created.id,
    });
    await loadAdminBoard();
  }

  async function handleSaveChild(payload: {
    name: string;
    avatar: string;
    colorKey: ChildColorKey;
    weeklyGoalStars: number;
    weeklyRewardText: string;
    monthlyGoalStars: number;
    monthlyRewardText: string;
    starterPreset?: boolean;
  }) {
    if (editingChild) {
      await api.updateChild(editingChild.id, payload);
    } else {
      const created = await api.createChild({ ...payload, weekStart });
      setSelectedChildId(created.id);
    }
    setEditingChild(null);
    await loadAdminBoard();
  }

  async function handleAddBonus(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSummary) return;
    await api.addBonusStars({
      childId: selectedSummary.child.id,
      weekStart,
      stars: bonusStarsCount,
      reason: bonusReason.trim() || "Comportamento esemplare!",
    });
    setBonusStarsCount(1);
    setBonusReason("");
    setBonusModalOpen(false);
    await loadAdminBoard();
  }

  async function handleDeleteBonus(bonusId: string) {
    await api.deleteBonusStar(bonusId);
    await loadAdminBoard();
  }

  async function handleToggleWeeklyClaim(currentlyClaimed: boolean) {
    if (!selectedSummary) return;
    if (currentlyClaimed) {
      await api.unclaimWeeklyGoal(selectedSummary.child.id, weekStart);
    } else {
      await api.claimWeeklyGoal(selectedSummary.child.id, weekStart);
      setConfettiKey((k) => k + 1);
    }
    await loadAdminBoard();
  }

  async function handleToggleMonthlyClaim(currentlyClaimed: boolean) {
    if (!selectedSummary) return;
    if (currentlyClaimed) {
      await api.unclaimMonthlyGoal(selectedSummary.child.id, selectedSummary.monthKey);
    } else {
      await api.claimMonthlyGoal(selectedSummary.child.id, selectedSummary.monthKey);
      setConfettiKey((k) => k + 1);
    }
    await loadAdminBoard();
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="font-display font-bold text-slate-600">Verifica sessione...</p>
      </div>
    );
  }

  if (!currentParent) {
    return (
      <AdminAuthGate
        initialized={initialized}
        onSuccess={(parent) => {
          setInitialized(true);
          setCurrentParent(parent);
        }}
        onNavigateHome={() => onNavigate("/")}
      />
    );
  }

  const selectedSummary =
    data?.children.find((c) => c.child.id === selectedChildId) ?? data?.children[0] ?? null;

  const assignedActivityIds = new Set(
    (selectedSummary?.tasks ?? [])
      .map((t) => t.activityId)
      .filter((id): id is string => Boolean(id))
  );

  return (
    <div className="min-h-screen pb-14">
      <ConfettiBurst triggerKey={confettiKey} />
      {/* Admin Top Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xl shadow-sm">
              ⭐
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 leading-tight">
                {data?.familyName ?? "Pannello Genitori"}
              </h1>
              <div className="text-xs font-semibold text-slate-500">
                Connesso come <span className="font-bold text-slate-700">{currentParent.name}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data?.publicToken && (
              <div className="inline-flex items-center rounded-xl bg-sky-50 border border-sky-200 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopyPublicLink()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold text-sky-800 hover:bg-sky-100 cursor-pointer"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedLink ? "Link copiato!" : "Copia link pubblico"}
                </button>
                <a
                  href={`/v/${data.publicToken}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Apri link pubblico"
                  className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-100"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Esci
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 flex items-center gap-1 overflow-x-auto pb-2">
          {[
            { key: "board" as const, label: "Tabellone", icon: LayoutGrid },
            { key: "activities" as const, label: `Attività (${data?.activities.length ?? 84})`, icon: ListChecks },
            { key: "rewards" as const, label: "Premi & Riscatti", icon: Gift },
            { key: "settings" as const, label: "Famiglia & Impostazioni", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition shrink-0 cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6">
        {!data && loading ? (
          <div className="rounded-3xl bg-white p-12 text-center shadow-sm border border-slate-200">
            <p className="font-display font-bold text-slate-600">Caricamento dati...</p>
          </div>
        ) : data && tab === "board" ? (
          <div className="space-y-5">
            {/* Child Tabs + Week Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {data.children.map((summary) => {
                  const active = selectedSummary?.child.id === summary.child.id;
                  const colorMeta = CHILD_COLORS[summary.child.colorKey] ?? CHILD_COLORS.amber;
                  return (
                    <div key={summary.child.id} className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedChildId(summary.child.id)}
                        className={`rounded-2xl px-3.5 py-2 flex items-center gap-2.5 border-2 transition cursor-pointer ${
                          active
                            ? "bg-white shadow-md"
                            : "bg-white/75 border-slate-200 hover:bg-white"
                        }`}
                        style={active ? { borderColor: colorMeta.ring } : undefined}
                      >
                        <span className="text-xl">{summary.child.avatar}</span>
                        <div className="text-left">
                          <div className="font-display font-bold text-slate-900 text-sm leading-tight">
                            {summary.child.name}
                          </div>
                          <div className="text-[11px] font-bold text-slate-500">
                            {summary.weekTotalStars} ⭐ sett. · {summary.availableStars} ⭐ disp.
                          </div>
                        </div>
                      </button>
                      {active && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingChild(summary.child);
                            setChildModalOpen(true);
                          }}
                          title={`Modifica ${summary.child.name}`}
                          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-blue-600 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setEditingChild(null);
                    setChildModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/70 hover:bg-blue-100 text-blue-700 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" />
                  Bambino
                </button>
              </div>

              <WeekNavigator weekStart={weekStart} onChange={setWeekStart} />
            </div>

            {data.children.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center shadow-sm border border-slate-200 space-y-4">
                <div className="text-5xl">🐼</div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Benvenuti in Tabellone Ricompense!
                </h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Inizia aggiungendo il profilo del primo bambino per creare la sua lavagna
                  settimanale con le stelline e gli obiettivi.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingChild(null);
                    setChildModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-sm font-extrabold shadow-md cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  Aggiungi il primo bambino
                </button>
              </div>
            ) : (
              selectedSummary && (
                <WeeklyBoardGrid
                  summary={selectedSummary}
                  weekStart={weekStart}
                  isAdmin
                  onToggleStar={(id, day) => void handleToggleStar(id, day)}
                  onDeleteTask={(id) => void handleDeleteTask(id)}
                  onMoveTask={(idx, dir) => void handleMoveTask(idx, dir)}
                  onOpenAddTask={() => setPickerOpen(true)}
                  onOpenBonusModal={() => setBonusModalOpen(true)}
                  onDeleteBonus={(id) => void handleDeleteBonus(id)}
                  onToggleWeeklyClaim={(claimed) => void handleToggleWeeklyClaim(claimed)}
                  onToggleMonthlyClaim={(claimed) => void handleToggleMonthlyClaim(claimed)}
                />
              )
            )}
          </div>
        ) : data && tab === "activities" ? (
          <AdminActivitiesTab
            activities={data.activities}
            selectedChild={selectedSummary?.child ?? null}
            onAddToBoard={async (act) => {
              await handleSelectActivity(act);
              setTab("board");
            }}
            onRefresh={loadAdminBoard}
          />
        ) : data && tab === "rewards" ? (
          <AdminRewardsTab
            selectedChild={selectedSummary}
            childrenList={data.children}
            rewards={data.rewards}
            recentRedemptions={data.recentRedemptions}
            recentGoalClaims={data.recentGoalClaims}
            onSelectChild={setSelectedChildId}
            onRefresh={loadAdminBoard}
            onCelebrate={() => setConfettiKey((k) => k + 1)}
          />
        ) : data && tab === "settings" ? (
          <AdminSettingsTab
            familyName={data.familyName}
            publicToken={data.publicToken}
            currentParent={data.currentParent}
            parents={data.parents}
            childrenProfiles={data.children.map((c) => c.child)}
            onOpenNewChild={() => {
              setEditingChild(null);
              setChildModalOpen(true);
            }}
            onEditChild={(c) => {
              setEditingChild(c);
              setChildModalOpen(true);
            }}
            onRefresh={loadAdminBoard}
          />
        ) : null}
      </main>

      {/* Activity Picker Modal */}
      {data && selectedSummary && (
        <ActivityPickerModal
          open={pickerOpen}
          childName={selectedSummary.child.name}
          activities={data.activities}
          alreadyAssignedActivityIds={assignedActivityIds}
          onClose={() => setPickerOpen(false)}
          onSelectActivity={handleSelectActivity}
          onCreateCustomAndAdd={handleCreateCustomAndAdd}
        />
      )}

      {/* Child Create/Edit Modal */}
      <ChildFormModal
        open={childModalOpen}
        editingChild={editingChild}
        onClose={() => {
          setChildModalOpen(false);
          setEditingChild(null);
        }}
        onSave={handleSaveChild}
      />

      {/* Bonus Stars Modal */}
      {bonusModalOpen && selectedSummary && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Stelle Bonus per {selectedSummary.child.name}
              </h2>
              <button
                type="button"
                onClick={() => setBonusModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddBonus(e)} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                  Numero di stelle
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={bonusStarsCount}
                  onChange={(e) => setBonusStarsCount(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                  Motivazione
                </label>
                <input
                  type="text"
                  required
                  value={bonusReason}
                  onChange={(e) => setBonusReason(e.target.value)}
                  placeholder="Es. Ha aiutato spontaneamente la sorellina!"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBonusModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-sm font-extrabold cursor-pointer"
                >
                  Assegna Bonus ⭐
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
