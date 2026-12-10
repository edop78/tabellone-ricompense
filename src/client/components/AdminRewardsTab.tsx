import { Gift, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { REWARD_ICONS } from "../../shared/constants.ts";
import type {
  ChildWeekSummary,
  GoalClaimItem,
  RewardItem,
  RewardRedemption,
} from "../../shared/types.ts";
import { api } from "../lib/api.ts";
import { IconBadge } from "./IconBadge.tsx";
import { RewardsShowcase } from "./RewardsShowcase.tsx";

interface AdminRewardsTabProps {
  selectedChild: ChildWeekSummary | null;
  childrenList: ChildWeekSummary[];
  rewards: RewardItem[];
  recentRedemptions: RewardRedemption[];
  recentGoalClaims: GoalClaimItem[];
  onSelectChild: (childId: string) => void;
  onRefresh: () => Promise<void>;
  onCelebrate?: () => void;
}

export function AdminRewardsTab({
  selectedChild,
  childrenList,
  rewards,
  recentRedemptions,
  recentGoalClaims,
  onSelectChild,
  onRefresh,
  onCelebrate,
}: AdminRewardsTabProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [costStars, setCostStars] = useState(15);
  const [icon, setIcon] = useState("gift");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  function startEdit(r: RewardItem) {
    setEditingId(r.id);
    setTitle(r.title);
    setDescription(r.description);
    setCostStars(r.costStars);
    setIcon(r.icon);
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCostStars(15);
    setIcon("gift");
  }

  async function handleSaveReward(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (editingId) {
        await api.updateReward(editingId, {
          title: title.trim(),
          description: description.trim(),
          costStars,
          icon,
          period: "salvadanaio",
        });
      } else {
        await api.createReward({
          title: title.trim(),
          description: description.trim(),
          costStars,
          icon,
          period: "salvadanaio",
        });
      }
      resetForm();
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteReward(id: string) {
    setBusy(true);
    try {
      await api.deleteReward(id);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeem(reward: RewardItem) {
    if (!selectedChild) return;
    setBusy(true);
    setFeedback(null);
    try {
      await api.redeemReward({ childId: selectedChild.child.id, rewardId: reward.id });
      setFeedback(`Premio "${reward.title}" riscattato per ${selectedChild.child.name}!`);
      onCelebrate?.();
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Errore durante il riscatto.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRedemption(redemptionId: string) {
    setBusy(true);
    try {
      await api.deleteRedemption(redemptionId);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Child selector for redemption */}
      {childrenList.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mr-1">
            Salvadanaio di:
          </span>
          {childrenList.map((c) => (
            <button
              key={c.child.id}
              type="button"
              onClick={() => onSelectChild(c.child.id)}
              className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold border cursor-pointer transition flex items-center gap-2 ${
                selectedChild?.child.id === c.child.id
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span>{c.child.avatar}</span>
              <span>{c.child.name}</span>
              <span className="opacity-85">({c.availableStars} ⭐)</span>
            </button>
          ))}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800">
          {feedback}
        </div>
      )}

      <RewardsShowcase
        selectedChild={selectedChild}
        rewards={rewards}
        recentRedemptions={recentRedemptions}
        recentGoalClaims={recentGoalClaims}
        isAdmin
        onRedeem={(r) => void handleRedeem(r)}
        onDeleteRedemption={(id) => void handleDeleteRedemption(id)}
      />

      {/* Manage Catalog */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingId ? "Modifica Premio" : "Aggiungi o Gestisci Premi"}
            </h2>
            <p className="text-xs text-slate-500">
              Personalizza il catalogo premi riscattabili con le stelle
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveReward} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titolo premio (es. Pizza a scelta)"
            className="sm:col-span-4 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrizione breve (opzionale)"
            className="sm:col-span-4 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="number"
            min={1}
            max={1000}
            required
            value={costStars}
            onChange={(e) => setCostStars(Number(e.target.value) || 10)}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
            title="Costo in stelle"
          />
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold bg-white"
          >
            {REWARD_ICONS.map((ic) => (
              <option key={ic.key} value={ic.key}>
                {ic.label}
              </option>
            ))}
          </select>

          <div className="sm:col-span-12 flex items-center justify-end gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Annulla modifica
              </button>
            )}
            <button
              type="submit"
              disabled={busy || !title.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 text-sm font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingId ? "Salva modifiche" : "Aggiungi premio"}
            </button>
          </div>
        </form>

        <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
          {rewards.map((r) => (
            <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <IconBadge name={r.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-800 truncate">{r.title}</div>
                  {r.description && (
                    <div className="text-xs text-slate-500 truncate">{r.description}</div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-extrabold text-amber-800">
                  {r.costStars} ⭐
                </span>
                <button
                  type="button"
                  onClick={() => startEdit(r)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteReward(r.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
