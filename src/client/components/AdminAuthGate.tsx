import { ArrowLeft, KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import type { ParentUser } from "../../shared/types.ts";
import { api } from "../lib/api.ts";

interface AdminAuthGateProps {
  initialized: boolean;
  onSuccess: (parent: ParentUser) => void;
  onNavigateHome: () => void;
}

export function AdminAuthGate({
  initialized,
  onSuccess,
  onNavigateHome,
}: AdminAuthGateProps) {
  const [familyName, setFamilyName] = useState("La Nostra Famiglia");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (!initialized) {
        const res = await api.setupFirstParent({
          familyName: familyName.trim() || "La Nostra Famiglia",
          name: name.trim(),
          email: email.trim(),
          password,
        });
        onSuccess(res.parent);
      } else {
        const res = await api.login({ email: email.trim(), password });
        onSuccess(res.parent);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore di autenticazione.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Torna alla home
        </button>

        <div className="rounded-3xl bg-white p-7 shadow-xl border border-slate-200">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              {initialized ? (
                <KeyRound className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 leading-tight">
                {initialized ? "Accesso Genitori" : "Configurazione Iniziale"}
              </h1>
              <p className="text-xs text-slate-500">
                {initialized
                  ? "Inserisci email o username e password per gestire il tabellone"
                  : "Crea il primo account genitore per attivare il tabellone di famiglia"}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!initialized && (
              <>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                    Nome Famiglia
                  </label>
                  <input
                    type="text"
                    required
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder="Es. Famiglia Rossi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                    Il tuo Nome
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Es. Mamma / Papà / Marco"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                {initialized ? "Email o Username" : "Email"}
              </label>
              <input
                type={initialized ? "text" : "email"}
                required
                autoComplete={initialized ? "username" : "email"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={initialized ? "nome@esempio.it oppure username" : "nome@esempio.it"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={initialized ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={initialized ? "••••••••" : "Minimo 6 caratteri"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-3 text-sm font-extrabold shadow-sm cursor-pointer transition"
            >
              <Sparkles className="w-4 h-4" />
              {submitting
                ? "Attendere..."
                : initialized
                ? "Accedi al Pannello"
                : "Crea Account e Inizia"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
