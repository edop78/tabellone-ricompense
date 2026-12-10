import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { CHILD_AVATARS, CHILD_COLORS } from "../../shared/constants.ts";
import type { ChildColorKey, ChildProfile } from "../../shared/types.ts";

interface ChildFormModalProps {
  open: boolean;
  editingChild: ChildProfile | null;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    avatar: string;
    colorKey: ChildColorKey;
    weeklyGoalStars: number;
    weeklyRewardText: string;
    monthlyGoalStars: number;
    monthlyRewardText: string;
    starterPreset?: boolean;
  }) => Promise<void>;
}

export function ChildFormModal({
  open,
  editingChild,
  onClose,
  onSave,
}: ChildFormModalProps) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🐼");
  const [colorKey, setColorKey] = useState<ChildColorKey>("amber");
  const [weeklyGoalStars, setWeeklyGoalStars] = useState(25);
  const [weeklyRewardText, setWeeklyRewardText] = useState("Sorpresa della settimana");
  const [monthlyGoalStars, setMonthlyGoalStars] = useState(100);
  const [monthlyRewardText, setMonthlyRewardText] = useState("Grande premio del mese");
  const [starterPreset, setStarterPreset] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingChild) {
      setName(editingChild.name);
      setAvatar(editingChild.avatar);
      setColorKey(editingChild.colorKey);
      setWeeklyGoalStars(editingChild.weeklyGoalStars);
      setWeeklyRewardText(editingChild.weeklyRewardText);
      setMonthlyGoalStars(editingChild.monthlyGoalStars);
      setMonthlyRewardText(editingChild.monthlyRewardText);
    } else {
      setName("");
      setAvatar("🐼");
      setColorKey("amber");
      setWeeklyGoalStars(25);
      setWeeklyRewardText("Sorpresa della settimana");
      setMonthlyGoalStars(100);
      setMonthlyRewardText("Grande premio del mese");
      setStarterPreset(true);
    }
  }, [editingChild, open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        avatar,
        colorKey,
        weeklyGoalStars,
        weeklyRewardText: weeklyRewardText.trim() || "Sorpresa della settimana",
        monthlyGoalStars,
        monthlyRewardText: monthlyRewardText.trim() || "Grande premio del mese",
        starterPreset: editingChild ? undefined : starterPreset,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {editingChild ? `Modifica ${editingChild.name}` : "Aggiungi Bambino/a"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
              Nome
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Es. Luca, Martina..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1.5">
              Avatar
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CHILD_AVATARS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setAvatar(em)}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border cursor-pointer transition ${
                    avatar === em
                      ? "bg-blue-50 border-blue-500 ring-2 ring-blue-300"
                      : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1.5">
              Colore delle stelline
            </label>
            <div className="grid grid-cols-5 gap-2">
              {Object.values(CHILD_COLORS).map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setColorKey(c.key)}
                  className={`rounded-xl py-2 px-1 flex flex-col items-center gap-1 border cursor-pointer ${
                    colorKey === c.key
                      ? "border-slate-800 bg-slate-50 ring-2 ring-slate-300"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border"
                    style={{ backgroundColor: c.starFill, borderColor: c.starStroke }}
                  />
                  <span className="text-[10px] font-bold text-slate-600 truncate w-full text-center">
                    {c.label.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                Obiettivo sett. ⭐
              </label>
              <input
                type="number"
                min={1}
                max={200}
                required
                value={weeklyGoalStars}
                onChange={(e) => setWeeklyGoalStars(Number(e.target.value) || 25)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                Premio della settimana
              </label>
              <input
                type="text"
                required
                value={weeklyRewardText}
                onChange={(e) => setWeeklyRewardText(e.target.value)}
                placeholder="Es. Pizza e film venerdì"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                Obiettivo mese ⭐
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={monthlyGoalStars}
                onChange={(e) => setMonthlyGoalStars(Number(e.target.value) || 100)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                Premio mensile
              </label>
              <input
                type="text"
                required
                value={monthlyRewardText}
                onChange={(e) => setMonthlyRewardText(e.target.value)}
                placeholder="Es. Gita al parco giochi / Gioco nuovo"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {!editingChild && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={starterPreset}
                onChange={(e) => setStarterPreset(e.target.checked)}
                className="rounded border-slate-300"
              />
              Includi 6 attività iniziali consigliate (modificabili in seguito)
            </label>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-sm cursor-pointer"
            >
              {saving ? "Salvataggio..." : editingChild ? "Salva modifiche" : "Crea tabellone"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
