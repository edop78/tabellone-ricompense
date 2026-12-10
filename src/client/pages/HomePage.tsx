import { ArrowRight, CheckCircle2, Eye, Lock, ShieldCheck, Sparkles, Star } from "lucide-react";
import { useState } from "react";

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [tokenInput, setTokenInput] = useState("");

  function handleOpenPublic(e: React.FormEvent) {
    e.preventDefault();
    const raw = tokenInput.trim();
    if (!raw) return;
    // Allow pasting either a full URL (/v/abc or https://.../v/abc) or just the token
    const match = /\/v\/([A-Za-z0-9_-]+)/.exec(raw);
    const token = match ? match[1] : raw.replace(/^\/+/, "");
    if (token) {
      onNavigate(`/v/${token}`);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-4xl mx-auto w-full my-auto space-y-8">
        {/* Hero */}
        <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 sm:p-10 text-white shadow-2xl border-4 border-blue-400/50">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider mb-4">
            <Sparkles className="w-4 h-4 text-amber-300" />
            Token Economy & Buone Abitudini
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight mb-4">
            Tabellone Ricompense
          </h1>
          <p className="text-sky-100 text-base sm:text-lg max-w-2xl leading-relaxed mb-6">
            Trasforma la routine quotidiana in un gioco positivo: 84 attività illustrate per
            fascia della giornata, stelline colorate per ogni bambino, obiettivi settimanali e un
            salvadanaio premi condivisibile con un link dedicato.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("/admin")}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-300 hover:bg-amber-200 text-amber-950 px-6 py-3.5 text-base font-extrabold shadow-lg cursor-pointer transition"
            >
              <ShieldCheck className="w-5 h-5" />
              Pannello Genitori
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Two Cards: Highlights + Open Public Link */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 rounded-3xl bg-white p-6 shadow-sm border border-slate-200 space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
              Cosa include il tabellone
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>84 attività pronte in italiano</strong> divise in 7 categorie colorate
                  (Mattina, Pasti, Scuola, Sera, Bagno, Casa, Comportamento Sociale) più tessere
                  personalizzate.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Più bambini</strong> con avatar e stelline dedicate, griglia
                  Lunedì–Domenica e storico settimanale.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Doppio sistema di premi:</strong> traguardo settimanale per ogni bambino
                  e salvadanaio stelle per riscattare premi dal catalogo.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Link pubblico privato:</strong> i bambini e i familiari consultano il
                  tabellone in sola lettura tramite un link segreto non indovinabile.
                </span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5 rounded-3xl bg-white p-6 shadow-sm border border-slate-200 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2 mb-2">
                <Eye className="w-5 h-5 text-sky-600" />
                Hai un link pubblico?
              </h2>
              <p className="text-sm text-slate-500 mb-4">
                Incolla qui il link o il codice del tabellone condiviso dai genitori per
                consultarlo subito.
              </p>
            </div>

            <form onSubmit={handleOpenPublic} className="space-y-3">
              <input
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Es. /v/AbCdEf123..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={!tokenInput.trim()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white py-2.5 text-sm font-extrabold cursor-pointer transition"
              >
                Apri Tabellone
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
