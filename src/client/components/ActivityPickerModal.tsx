import { Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_LIST } from "../../shared/constants.ts";
import type { Activity, CategoryKey } from "../../shared/types.ts";
import { IconBadge } from "./IconBadge.tsx";

interface ActivityPickerModalProps {
  open: boolean;
  childName: string;
  activities: Activity[];
  alreadyAssignedActivityIds: Set<string>;
  onClose: () => void;
  onSelectActivity: (activity: Activity) => Promise<void>;
  onCreateCustomAndAdd: (payload: {
    title: string;
    category: CategoryKey;
    icon: string;
  }) => Promise<void>;
}

export function ActivityPickerModal({
  open,
  childName,
  activities,
  alreadyAssignedActivityIds,
  onClose,
  onSelectActivity,
  onCreateCustomAndAdd,
}: ActivityPickerModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | "all">("all");
  const [search, setSearch] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customCategory, setCustomCategory] = useState<CategoryKey>("domestico");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (selectedCategory !== "all" && a.category !== selectedCategory) return false;
      if (q && !a.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activities, selectedCategory, search]);

  if (!open) return null;

  async function handlePick(act: Activity) {
    setBusyId(act.id);
    try {
      await onSelectActivity(act);
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customTitle.trim()) return;
    setBusyId("custom");
    try {
      await onCreateCustomAndAdd({
        title: customTitle.trim(),
        category: customCategory,
        icon: "star",
      });
      setCustomTitle("");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Aggiungi attività per {childName}
            </h2>
            <p className="text-xs text-slate-500">
              Scegli dalle {activities.length} attività della libreria o crea una tessera personalizzata
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filters */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca attività (es. denti, tavolo, compiti, acqua...)"
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                selectedCategory === "all"
                  ? "bg-slate-800 text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Tutte ({activities.length})
            </button>
            {CATEGORY_LIST.map((cat) => {
              const active = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className="px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition border"
                  style={
                    active
                      ? { backgroundColor: cat.tileBg, color: "#fff", borderColor: cat.tileBg }
                      : {
                          backgroundColor: cat.softBg,
                          color: cat.textColor,
                          borderColor: cat.borderColor,
                        }
                  }
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Activities Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Nessuna attività trovata con questo filtro.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {filtered.map((act) => {
                const cat = CATEGORIES[act.category] ?? CATEGORIES.domestico;
                const alreadyOnBoard = alreadyAssignedActivityIds.has(act.id);
                const isBusy = busyId === act.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handlePick(act)}
                    className="text-left rounded-xl p-2.5 text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition flex items-center gap-2.5 cursor-pointer relative"
                    style={{ backgroundColor: cat.tileBg }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                      <IconBadge name={act.icon} className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-snug">{act.title}</div>
                      <div className="text-[10px] text-white/75 font-semibold">
                        {alreadyOnBoard ? "Già sul tabellone (aggiungi di nuovo)" : cat.shortLabel}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 shrink-0 opacity-85" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Inline Custom Activity Creator */}
        <form
          onSubmit={handleCreateCustom}
          className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2.5"
        >
          <span className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
            Tessera personalizzata:
          </span>
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Es. Mettere le scarpe nell'armadio"
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value as CategoryKey)}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
          >
            {CATEGORY_LIST.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!customTitle.trim() || busyId === "custom"}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-1.5 text-sm font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crea e aggiungi
          </button>
        </form>
      </div>
    </div>
  );
}
