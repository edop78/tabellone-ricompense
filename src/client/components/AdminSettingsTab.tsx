import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import type { ChildProfile, ParentUser } from "../../shared/types.ts";
import { api } from "../lib/api.ts";

interface AdminSettingsTabProps {
  familyName: string;
  publicToken: string;
  currentParent: ParentUser;
  parents: ParentUser[];
  childrenProfiles: ChildProfile[];
  onOpenNewChild: () => void;
  onEditChild: (child: ChildProfile) => void;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({
  familyName,
  publicToken,
  currentParent,
  parents,
  childrenProfiles,
  onOpenNewChild,
  onEditChild,
  onRefresh,
}: AdminSettingsTabProps) {
  const [nameInput, setNameInput] = useState(familyName);
  const [copied, setCopied] = useState(false);

  const [newParentName, setNewParentName] = useState("");
  const [newParentEmail, setNewParentEmail] = useState("");
  const [newParentPassword, setNewParentPassword] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const publicUrl = `${window.location.origin}/v/${publicToken}`;

  async function handleCopyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSaveFamilyName(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.updateFamily(nameInput);
      setStatusMsg("Nome della famiglia aggiornato.");
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Errore.");
    }
  }

  async function handleRegenerateToken() {
    if (
      !window.confirm(
        "Sei sicuro di voler rigenerare il link pubblico? Il vecchio link smetterà di funzionare."
      )
    ) {
      return;
    }
    await api.regeneratePublicToken();
    setStatusMsg("Nuovo link pubblico generato.");
    await onRefresh();
  }

  async function handleAddParent(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.createParent({
        name: newParentName.trim(),
        email: newParentEmail.trim(),
        password: newParentPassword,
      });
      setNewParentName("");
      setNewParentEmail("");
      setNewParentPassword("");
      setStatusMsg("Nuovo account genitore aggiunto.");
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Errore.");
    }
  }

  async function handleDeleteParent(id: string) {
    if (!window.confirm("Rimuovere questo account genitore?")) return;
    await api.deleteParent(id);
    await onRefresh();
  }

  async function handleDeleteChild(child: ChildProfile) {
    if (
      !window.confirm(
        `Vuoi davvero archiviare il profilo di ${child.name}? Le sue stelle storiche resteranno nel database ma non apparirà più sul tabellone.`
      )
    ) {
      return;
    }
    await api.deleteChild(child.id);
    await onRefresh();
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setStatusMsg("Password aggiornata con successo.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Errore cambio password.");
    }
  }

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Public Link + Family Name */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Link Pubblico di Consultazione
              </h2>
              <p className="text-xs text-slate-500">
                Condividi questo link segreto (sola lettura) su tablet o con i nonni
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs font-mono text-slate-700 break-all">
            {publicUrl}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copiato!" : "Copia link"}
            </button>
            <a
              href={`/v/${publicToken}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 text-xs font-extrabold"
            >
              <ExternalLink className="w-4 h-4" />
              Apri anteprima
            </a>
            <button
              type="button"
              onClick={() => void handleRegenerateToken()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Rigenera link
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Nome della Famiglia</h2>
          <form onSubmit={handleSaveFamilyName} className="flex gap-2">
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-sm font-extrabold cursor-pointer"
            >
              Salva
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mb-2 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              Cambia la tua password
            </h3>
            <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Password attuale"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nuova (min 6)"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-800 hover:bg-slate-900 text-white px-3 py-2 text-xs font-extrabold cursor-pointer"
              >
                Aggiorna
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Children Management */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Bambini</h2>
              <p className="text-xs text-slate-500">Gestisci profili, obiettivi e colori</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenNewChild}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Aggiungi bambino
          </button>
        </div>

        {childrenProfiles.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">Nessun bambino configurato.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {childrenProfiles.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 bg-slate-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-3xl">{c.avatar}</span>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-slate-900 truncate">{c.name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      Obiettivo: {c.weeklyGoalStars} ⭐ · {c.weeklyRewardText}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditChild(c)}
                    className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteChild(c)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Parents Accounts */}
      <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Account Genitori ({parents.length})
            </h2>
            <p className="text-xs text-slate-500">
              Aggiungi un secondo genitore con semplice username (o email) e password
            </p>
          </div>
        </div>

        <form onSubmit={handleAddParent} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            required
            value={newParentName}
            onChange={(e) => setNewParentName(e.target.value)}
            placeholder="Nome (es. Mamma)"
            className="sm:col-span-3 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="text"
            required
            minLength={3}
            value={newParentEmail}
            onChange={(e) => setNewParentEmail(e.target.value)}
            placeholder="Username o Email (es. mamma)"
            className="sm:col-span-4 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newParentPassword}
            onChange={(e) => setNewParentPassword(e.target.value)}
            placeholder="Password (min 6)"
            className="sm:col-span-3 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-sm font-extrabold cursor-pointer"
          >
            Aggiungi
          </button>
        </form>

        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {parents.map((p) => (
            <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
              <div>
                <span className="font-bold text-slate-900">{p.name}</span>{" "}
                <span className="text-slate-500">({p.email})</span>
                {p.id === currentParent.id && (
                  <span className="ml-2 rounded-md bg-blue-50 text-blue-700 px-2 py-0.5 text-[11px] font-extrabold">
                    Tu
                  </span>
                )}
              </div>
              {p.id !== currentParent.id && (
                <button
                  type="button"
                  onClick={() => void handleDeleteParent(p.id)}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Rimuovi
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
