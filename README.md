# Tabellone Ricompense ⭐

Applicazione web interattiva in italiano per gestire la **token economy** in famiglia, ispirata al tabellone magnetico *Smart Panda*:
- **84 attività precaricate** in italiano suddivise nelle **7 categorie colorate** (Mattina, Pasti, Scuola e Attività, Sera e Nanna, Bagno e Igiene, Faccende Domestiche, Comportamento Sociale) + tessere personalizzabili.
- **Più bambini** con avatar, colore stelle dedicato, griglia settimanale Lunedì–Domenica e storico delle settimane.
- **Doppio sistema di ricompense**: obiettivo settimanale per bambino + salvadanaio stelle con catalogo premi riscattabili.
- **Pannello Admin Genitore** (`/admin`) protetto da email/password (PBKDF2-SHA256 + sessioni HttpOnly su D1).
- **Link Pubblico in sola lettura** (`/v/<token>`) condivisibile con bambini o familiari e rigenerabile in qualsiasi momento.

## Stack Tecnico
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Backend / Edge:** Hono su Cloudflare Workers (`@cloudflare/vite-plugin`)
- **Database:** Cloudflare D1 (SQLite serverless)
- **CI/CD:** GitHub Actions

---

## Sviluppo Locale

1. Installa le dipendenze:
   ```bash
   npm install
   ```

2. Applica le migrazioni sul database D1 locale (include schema + 84 attività + 4 premi iniziali):
   ```bash
   npm run db:migrate:local
   ```

3. Avvia il server di sviluppo (Frontend Vite + Worker Hono + D1 locale):
   ```bash
   npm run dev
   ```

4. Apri `http://localhost:5173/admin` per completare la configurazione iniziale (nome famiglia, primo account genitore) e ottenere il tuo link pubblico `/v/<token>`.

---

## Deploy su GitHub + Cloudflare Workers + D1

1. **Crea il database D1 su Cloudflare:**
   ```bash
   npx wrangler login
   npx wrangler d1 create tabellone-ricompense-db
   ```
   Copia l'`UUID` restituito dal comando e sostituisci `"00000000-0000-0000-0000-000000000000"` in `wrangler.jsonc` (`d1_databases[0].database_id`).

2. **Configura i Secrets su GitHub** (*Settings → Secrets and variables → Actions*):
   - `CLOUDFLARE_API_TOKEN`: token API Cloudflare con permessi **Workers Scripts: Edit**, **D1: Edit**, **Account Settings: Read**.
   - `CLOUDFLARE_ACCOUNT_ID`: il tuo Account ID Cloudflare.

3. **Fai push sul branch `main`:**
   Il workflow `.github/workflows/deploy.yml` eseguirà automaticamente:
   - `npm run typecheck`
   - `npm test`
   - `npm run build`
   - `wrangler d1 migrations apply tabellone-ricompense-db --remote`
   - `wrangler deploy`

4. **Primo accesso online:**
   Visita `https://<tuo-worker>.workers.dev/admin` per registrare il primo account genitore. Da quel momento la registrazione iniziale viene bloccata e potrai aggiungere eventuali altri genitori dalle Impostazioni.
