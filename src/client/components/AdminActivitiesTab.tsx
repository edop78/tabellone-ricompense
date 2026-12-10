import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_LIST } from "../../shared/constants.ts";
import type { Activity, CategoryKey, ChildProfile } from "../../shared/types.ts";
import { api } from "../lib/api.ts";
import { IconBadge } from "./IconBadge.tsx";

interface AdminActivitiesTabProps {
  activities: Activity[];
  selectedChild: ChildProfile | null;
  onAddToBoard: (activity: Activity) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function AdminActivitiesTab({
  activities,
  selectedChild,
  onAddToBoard,
  onRefresh,
}: AdminActivitiesTabProps) {
  const [category, setCategory] = useState<CategoryKey | "all">("all");
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<CategoryKey>("domestico");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<CategoryKey>("domestico");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (q && !a.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activities, category, search]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    try {
      await api.createActivity({ title: newTitle.trim(), category: newCategory, icon: "star" });
      setNewTitle("");
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editTitle.trim()) return;
    setBusy(true);
    try {
      await api.updateActivity(id, { title: editTitle.trim(), category: editCategory });
      setEditingId(null);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    try {
      await api.deleteActivity(id);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Create Custom Activity */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200">
        <h2 className="font-display text-lg font-bold text-slate-900 mb-3">
          Nuova Attività Personalizzata
        </h2>
        <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Es. Mettere a posto lo zaino appena tornato"
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as CategoryKey)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold bg-white"
          >
            {CATEGORY_LIST.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy || !newTitle.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 text-sm font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crea attività
          </button>
        </form>
      </div>

      {/* Catalog Grid */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Libreria Attività ({activities.length})
            </h2>
            <p className="text-xs text-slate-500">
              {selectedChild
                ? `Clicca "+ Tabellone" per aggiungere una tessera a ${selectedChild.name}`
                : "Tutte le tessere delle 7 categorie del tabellone"}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca attività..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
              category === "all"
                ? "bg-slate-800 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tutte
          </button>
          {CATEGORY_LIST.map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer border"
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filtered.map((act) => {
            const cat = CATEGORIES[act.category] ?? CATEGORIES.domestico;
            const isEditing = editingId === act.id;
            if (isEditing) {
              return (
                <div
                  key={act.id}
                  className="rounded-xl p-3 border-2 border-blue-400 bg-blue-50/50 space-y-2"
                >
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as CategoryKey)}
                      className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                    >
                      {CATEGORY_LIST.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.shortLabel}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2 py-1 text-xs font-bold text-slate-600 cursor-pointer"
                      >
                        Annulla
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(act.id)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Salva
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={act.id}
                className="rounded-xl p-2.5 text-white shadow-sm flex items-center gap-2.5"
                style={{ backgroundColor: cat.tileBg }}
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                  <IconBadge name={act.icon} className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold leading-snug">{act.title}</div>
                  <div className="text-[10px] text-white/75 font-semibold">{cat.shortLabel}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {selectedChild && (
                    <button
                      type="button"
                      onClick={() => void onAddToBoard(act)}
                      title={`Aggiungi al tabellone di ${selectedChild.name}`}
                      className="rounded-lg bg-white/25 hover:bg-white/35 px-2 py-1 text-[11px] font-extrabold cursor-pointer"
                    >
                      + Tabellone
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(act.id);
                      setEditTitle(act.title);
                      setEditCategory(act.category);
                    }}
                    title="Modifica"
                    className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(act.id)}
                    title="Elimina"
                    className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
