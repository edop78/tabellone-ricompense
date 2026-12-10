import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { getCurrentWeekStart, getMonthKeyForWeek, normalizeToMonday } from "../shared/dates.ts";
import type { CategoryKey, ChildColorKey, ParentUser, RewardPeriod } from "../shared/types.ts";
import {
  buildAdminBoard,
  buildPublicBoard,
  ensureWeekBoardMaterialized,
  getChildLifetimeBalance,
  seedStarterTasksForChild,
} from "./boardService.ts";
import {
  generateId,
  generatePublicToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "./crypto.ts";
import type { AppVariables, Env } from "./types.ts";

const SESSION_COOKIE_NAME = "tr_session";
const SESSION_DAYS = 30;

const VALID_CATEGORIES = new Set<CategoryKey>([
  "mattina",
  "pasti",
  "scuola",
  "sera",
  "bagno",
  "domestico",
  "sociale",
]);

const VALID_COLORS = new Set<ChildColorKey>(["amber", "sky", "rose", "violet", "emerald"]);
const VALID_REWARD_PERIODS = new Set<RewardPeriod>(["weekly", "monthly", "salvadanaio"]);

function parseWeekParam(raw?: string | null): string {
  if (!raw) return getCurrentWeekStart();
  try {
    return normalizeToMonday(raw);
  } catch {
    return getCurrentWeekStart();
  }
}

function isHttpsRequest(reqUrl: string): boolean {
  try {
    return new URL(reqUrl).protocol === "https:";
  } catch {
    return false;
  }
}

async function getAuthenticatedParent(
  c: { req: { url: string }; env: Env },
  rawToken: string | undefined
): Promise<ParentUser | null> {
  if (!rawToken) return null;
  const tokenHash = await sha256Hex(rawToken);
  const row = await c.env.DB.prepare(
    `SELECT p.id, p.name, p.email, p.created_at, s.expires_at
     FROM sessions s
     JOIN parents p ON p.id = s.parent_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first<{ id: string; name: string; email: string; created_at: string; expires_at: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await c.env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

async function createSessionForParent(
  db: Env["DB"],
  parentId: string
): Promise<{ rawToken: string; maxAge: number }> {
  const rawToken = generatePublicToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expiresAt = new Date(Date.now() + maxAge * 1000).toISOString();

  await db
    .prepare(`INSERT INTO sessions (token_hash, parent_id, expires_at) VALUES (?, ?, ?)`)
    .bind(tokenHash, parentId, expiresAt)
    .run();

  return { rawToken, maxAge };
}

export function createApp() {
  const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

  app.get("/api/health", async (c) => {
    await c.env.DB.prepare(`SELECT 1`).first();
    return c.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Auth status: tells UI if initial setup is required or user is logged in
  app.get("/api/auth/status", async (c) => {
    const countRow = await c.env.DB.prepare(`SELECT COUNT(*) AS cnt FROM parents`).first<{
      cnt: number;
    }>();
    const initialized = (countRow?.cnt ?? 0) > 0;
    const rawToken = getCookie(c, SESSION_COOKIE_NAME);
    const parent = initialized ? await getAuthenticatedParent(c, rawToken) : null;
    return c.json({ initialized, parent });
  });

  // First-time setup: creates the very first parent account & family_settings
  app.post("/api/auth/setup", async (c) => {
    const countRow = await c.env.DB.prepare(`SELECT COUNT(*) AS cnt FROM parents`).first<{
      cnt: number;
    }>();
    if ((countRow?.cnt ?? 0) > 0) {
      return c.json({ error: "Setup iniziale già completato. Effettua il login." }, 409);
    }

    const body = await c.req.json<{
      name?: string;
      email?: string;
      password?: string;
      familyName?: string;
    }>();

    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const familyName = (body.familyName ?? "La Nostra Famiglia").trim() || "La Nostra Famiglia";

    if (!name || !email.includes("@") || password.length < 6) {
      return c.json(
        { error: "Inserisci nome, email valida e una password di almeno 6 caratteri." },
        400
      );
    }

    const parentId = generateId("par");
    const passwordHash = await hashPassword(password);
    const publicToken = generatePublicToken(14);

    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO family_settings (id, family_name, public_token)
         VALUES (1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET family_name = excluded.family_name, public_token = excluded.public_token`
      ).bind(familyName, publicToken),
      c.env.DB.prepare(
        `INSERT INTO parents (id, name, email, password_hash) VALUES (?, ?, ?, ?)`
      ).bind(parentId, name, email, passwordHash),
    ]);

    const { rawToken, maxAge } = await createSessionForParent(c.env.DB, parentId);
    setCookie(c, SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge,
      secure: isHttpsRequest(c.req.url),
    });

    return c.json(
      {
        parent: { id: parentId, name, email, createdAt: new Date().toISOString() },
        publicToken,
      },
      201
    );
  });

  app.post("/api/auth/login", async (c) => {
    const body = await c.req.json<{ email?: string; identifier?: string; password?: string }>();
    const identifier = (body.identifier ?? body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return c.json({ error: "Email/username e password sono obbligatori." }, 400);
    }

    const row = await c.env.DB.prepare(
      `SELECT id, name, email, password_hash, created_at FROM parents WHERE email = ?`
    )
      .bind(identifier)
      .first<{
        id: string;
        name: string;
        email: string;
        password_hash: string;
        created_at: string;
      }>();

    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return c.json({ error: "Credenziali non valide." }, 401);
    }

    const { rawToken, maxAge } = await createSessionForParent(c.env.DB, row.id);
    setCookie(c, SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge,
      secure: isHttpsRequest(c.req.url),
    });

    return c.json({
      parent: {
        id: row.id,
        name: row.name,
        email: row.email,
        createdAt: row.created_at,
      },
    });
  });

  app.post("/api/auth/logout", async (c) => {
    const rawToken = getCookie(c, SESSION_COOKIE_NAME);
    if (rawToken) {
      const tokenHash = await sha256Hex(rawToken);
      await c.env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    }
    deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
    return c.json({ ok: true });
  });

  // Public read-only board endpoint protected by unguessable token
  app.get("/api/public/board/:token", async (c) => {
    const token = c.req.param("token");
    const settings = await c.env.DB.prepare(
      `SELECT public_token FROM family_settings WHERE id = 1`
    ).first<{ public_token: string }>();

    if (!settings || settings.public_token !== token) {
      return c.json({ error: "Link del tabellone non valido o revocato." }, 404);
    }

    const weekStart = parseWeekParam(c.req.query("week"));
    const data = await buildPublicBoard(c.env.DB, weekStart, false);
    return c.json(data);
  });

  // Auth middleware for all /api/admin/* endpoints
  app.use("/api/admin/*", async (c, next) => {
    const rawToken = getCookie(c, SESSION_COOKIE_NAME);
    const parent = await getAuthenticatedParent(c, rawToken);
    if (!parent) {
      return c.json({ error: "Sessione non valida o scaduta." }, 401);
    }
    c.set("parent", parent);
    await next();
  });

  app.get("/api/admin/board", async (c) => {
    const weekStart = parseWeekParam(c.req.query("week"));
    const parent = c.get("parent");
    const data = await buildAdminBoard(c.env.DB, weekStart, parent);
    return c.json(data);
  });

  // Family settings & public link management
  app.patch("/api/admin/family", async (c) => {
    const body = await c.req.json<{ familyName?: string }>();
    const familyName = (body.familyName ?? "").trim();
    if (!familyName) {
      return c.json({ error: "Il nome della famiglia non può essere vuoto." }, 400);
    }
    await c.env.DB.prepare(
      `UPDATE family_settings SET family_name = ?, updated_at = datetime('now') WHERE id = 1`
    )
      .bind(familyName)
      .run();
    return c.json({ familyName });
  });

  app.post("/api/admin/family/regenerate-token", async (c) => {
    const newToken = generatePublicToken(14);
    await c.env.DB.prepare(
      `UPDATE family_settings SET public_token = ?, updated_at = datetime('now') WHERE id = 1`
    )
      .bind(newToken)
      .run();
    return c.json({ publicToken: newToken });
  });

  // Parents management (same family)
  app.post("/api/admin/parents", async (c) => {
    const body = await c.req.json<{
      name?: string;
      email?: string;
      username?: string;
      password?: string;
    }>();
    const name = (body.name ?? "").trim();
    const identifier = (body.username ?? body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!name || identifier.length < 3 || /\s/.test(identifier) || password.length < 6) {
      return c.json(
        {
          error:
            "Inserisci nome, username (min 3 caratteri, senza spazi) o email e password di almeno 6 caratteri.",
        },
        400
      );
    }

    const existing = await c.env.DB.prepare(`SELECT id FROM parents WHERE email = ?`)
      .bind(identifier)
      .first<{ id: string }>();
    if (existing) {
      return c.json({ error: "Esiste già un account genitore con questo username o email." }, 409);
    }

    const id = generateId("par");
    const passwordHash = await hashPassword(password);
    await c.env.DB.prepare(
      `INSERT INTO parents (id, name, email, password_hash) VALUES (?, ?, ?, ?)`
    )
      .bind(id, name, identifier, passwordHash)
      .run();

    return c.json({ id, name, email: identifier }, 201);
  });

  app.post("/api/admin/auth/change-password", async (c) => {
    const parent = c.get("parent");
    const body = await c.req.json<{ currentPassword?: string; newPassword?: string }>();
    const currentPassword = body.currentPassword ?? "";
    const newPassword = body.newPassword ?? "";

    if (newPassword.length < 6) {
      return c.json({ error: "La nuova password deve avere almeno 6 caratteri." }, 400);
    }

    const row = await c.env.DB.prepare(`SELECT password_hash FROM parents WHERE id = ?`)
      .bind(parent.id)
      .first<{ password_hash: string }>();
    if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
      return c.json({ error: "Password attuale non corretta." }, 400);
    }

    const newHash = await hashPassword(newPassword);
    await c.env.DB.prepare(`UPDATE parents SET password_hash = ? WHERE id = ?`)
      .bind(newHash, parent.id)
      .run();

    return c.json({ ok: true });
  });

  app.delete("/api/admin/parents/:id", async (c) => {
    const currentParent = c.get("parent");
    const targetId = c.req.param("id");
    if (targetId === currentParent.id) {
      return c.json({ error: "Non puoi eliminare il tuo stesso account mentre sei connesso." }, 400);
    }
    await c.env.DB.prepare(`DELETE FROM parents WHERE id = ?`).bind(targetId).run();
    return c.json({ ok: true });
  });

  // Children CRUD
  app.post("/api/admin/children", async (c) => {
    const body = await c.req.json<{
      name?: string;
      avatar?: string;
      colorKey?: ChildColorKey;
      weeklyGoalStars?: number;
      weeklyRewardText?: string;
      monthlyGoalStars?: number;
      monthlyRewardText?: string;
      weekStart?: string;
      starterPreset?: boolean;
    }>();

    const name = (body.name ?? "").trim();
    if (!name) {
      return c.json({ error: "Il nome del bambino è obbligatorio." }, 400);
    }

    const avatar = (body.avatar ?? "🐼").trim() || "🐼";
    const colorKey: ChildColorKey = VALID_COLORS.has(body.colorKey as ChildColorKey)
      ? (body.colorKey as ChildColorKey)
      : "amber";
    const weeklyGoalStars = Math.max(1, Math.min(200, Number(body.weeklyGoalStars ?? 25) || 25));
    const weeklyRewardText =
      (body.weeklyRewardText ?? "Sorpresa della settimana").trim() || "Sorpresa della settimana";
    const monthlyGoalStars = Math.max(1, Math.min(1000, Number(body.monthlyGoalStars ?? 100) || 100));
    const monthlyRewardText =
      (body.monthlyRewardText ?? "Grande premio del mese").trim() || "Grande premio del mese";

    const maxOrder = await c.env.DB.prepare(
      `SELECT COALESCE(MAX(sort_order), -1) AS max_ord FROM children`
    ).first<{ max_ord: number }>();

    const id = generateId("ch");
    await c.env.DB.prepare(
      `INSERT INTO children (id, name, avatar, color_key, weekly_goal_stars, weekly_reward_text, monthly_goal_stars, monthly_reward_text, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        name,
        avatar,
        colorKey,
        weeklyGoalStars,
        weeklyRewardText,
        monthlyGoalStars,
        monthlyRewardText,
        (maxOrder?.max_ord ?? -1) + 1
      )
      .run();

    if (body.starterPreset !== false) {
      const weekStart = parseWeekParam(body.weekStart);
      await seedStarterTasksForChild(c.env.DB, id, weekStart);
    }

    return c.json({ id }, 201);
  });

  app.patch("/api/admin/children/:id", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<{
      name?: string;
      avatar?: string;
      colorKey?: ChildColorKey;
      weeklyGoalStars?: number;
      weeklyRewardText?: string;
      monthlyGoalStars?: number;
      monthlyRewardText?: string;
    }>();

    const existing = await c.env.DB.prepare(`SELECT id FROM children WHERE id = ? AND active = 1`)
      .bind(id)
      .first<{ id: string }>();
    if (!existing) {
      return c.json({ error: "Bambino non trovato." }, 404);
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (body.name !== undefined) {
      const trimmed = body.name.trim();
      if (!trimmed) return c.json({ error: "Il nome non può essere vuoto." }, 400);
      updates.push("name = ?");
      values.push(trimmed);
    }
    if (body.avatar !== undefined) {
      updates.push("avatar = ?");
      values.push(body.avatar.trim() || "🐼");
    }
    if (body.colorKey !== undefined && VALID_COLORS.has(body.colorKey)) {
      updates.push("color_key = ?");
      values.push(body.colorKey);
    }
    if (body.weeklyGoalStars !== undefined) {
      updates.push("weekly_goal_stars = ?");
      values.push(Math.max(1, Math.min(200, Number(body.weeklyGoalStars) || 25)));
    }
    if (body.weeklyRewardText !== undefined) {
      updates.push("weekly_reward_text = ?");
      values.push(body.weeklyRewardText.trim() || "Sorpresa della settimana");
    }
    if (body.monthlyGoalStars !== undefined) {
      updates.push("monthly_goal_stars = ?");
      values.push(Math.max(1, Math.min(1000, Number(body.monthlyGoalStars) || 100)));
    }
    if (body.monthlyRewardText !== undefined) {
      updates.push("monthly_reward_text = ?");
      values.push(body.monthlyRewardText.trim() || "Grande premio del mese");
    }

    if (updates.length > 0) {
      values.push(id);
      await c.env.DB.prepare(`UPDATE children SET ${updates.join(", ")} WHERE id = ?`)
        .bind(...values)
        .run();
    }

    return c.json({ ok: true });
  });

  app.delete("/api/admin/children/:id", async (c) => {
    const id = c.req.param("id");
    await c.env.DB.prepare(`UPDATE children SET active = 0 WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });

  // Board tasks for a child & week
  app.post("/api/admin/board/tasks", async (c) => {
    const body = await c.req.json<{
      childId?: string;
      weekStart?: string;
      activityId?: string;
      title?: string;
      category?: CategoryKey;
      icon?: string;
    }>();

    const childId = body.childId ?? "";
    const weekStart = parseWeekParam(body.weekStart);

    const child = await c.env.DB.prepare(`SELECT id FROM children WHERE id = ? AND active = 1`)
      .bind(childId)
      .first<{ id: string }>();
    if (!child) {
      return c.json({ error: "Bambino non trovato." }, 404);
    }

    await ensureWeekBoardMaterialized(c.env.DB, childId, weekStart);

    let activityId: string | null = null;
    let title = (body.title ?? "").trim();
    let category: CategoryKey = VALID_CATEGORIES.has(body.category as CategoryKey)
      ? (body.category as CategoryKey)
      : "domestico";
    let icon = (body.icon ?? "star").trim() || "star";

    if (body.activityId) {
      const act = await c.env.DB.prepare(
        `SELECT id, title, category, icon FROM activities WHERE id = ? AND active = 1`
      )
        .bind(body.activityId)
        .first<{ id: string; title: string; category: CategoryKey; icon: string }>();
      if (!act) {
        return c.json({ error: "Attività non trovata." }, 404);
      }
      activityId = act.id;
      title = act.title;
      category = act.category;
      icon = act.icon;
    } else if (!title) {
      return c.json({ error: "Specifica un'attività o un titolo." }, 400);
    }

    const maxOrder = await c.env.DB.prepare(
      `SELECT COALESCE(MAX(sort_order), -1) AS max_ord FROM board_tasks WHERE child_id = ? AND week_start = ?`
    )
      .bind(childId, weekStart)
      .first<{ max_ord: number }>();

    const id = generateId("bt");
    await c.env.DB.prepare(
      `INSERT INTO board_tasks (id, child_id, week_start, activity_id, title_snapshot, category, icon, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, childId, weekStart, activityId, title, category, icon, (maxOrder?.max_ord ?? -1) + 1)
      .run();

    return c.json({ id }, 201);
  });

  app.delete("/api/admin/board/tasks/:id", async (c) => {
    const id = c.req.param("id");
    await c.env.DB.prepare(`DELETE FROM board_tasks WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });

  app.post("/api/admin/board/tasks/reorder", async (c) => {
    const body = await c.req.json<{ taskIds?: string[] }>();
    const taskIds = body.taskIds ?? [];
    if (taskIds.length === 0) return c.json({ ok: true });

    const stmts = taskIds.map((id, idx) =>
      c.env.DB.prepare(`UPDATE board_tasks SET sort_order = ? WHERE id = ?`).bind(idx, id)
    );
    await c.env.DB.batch(stmts);
    return c.json({ ok: true });
  });

  // Toggle star on grid
  app.post("/api/admin/stars/toggle", async (c) => {
    const body = await c.req.json<{ boardTaskId?: string; dayIndex?: number }>();
    const boardTaskId = body.boardTaskId ?? "";
    const dayIndex = Number(body.dayIndex);

    if (!boardTaskId || !Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex > 6) {
      return c.json({ error: "Parametri stella non validi." }, 400);
    }

    const task = await c.env.DB.prepare(
      `SELECT id, child_id, week_start FROM board_tasks WHERE id = ?`
    )
      .bind(boardTaskId)
      .first<{ id: string; child_id: string; week_start: string }>();

    if (!task) {
      return c.json({ error: "Attività del tabellone non trovata." }, 404);
    }

    const existing = await c.env.DB.prepare(
      `SELECT id FROM star_entries WHERE board_task_id = ? AND day_index = ?`
    )
      .bind(boardTaskId, dayIndex)
      .first<{ id: string }>();

    if (existing) {
      await c.env.DB.prepare(`DELETE FROM star_entries WHERE id = ?`).bind(existing.id).run();
      return c.json({ earned: false });
    }

    await c.env.DB.prepare(
      `INSERT INTO star_entries (id, board_task_id, child_id, week_start, day_index)
       VALUES (?, ?, ?, ?, ?)`
    )
      .bind(generateId("st"), boardTaskId, task.child_id, task.week_start, dayIndex)
      .run();

    return c.json({ earned: true });
  });

  // Bonus stars
  app.post("/api/admin/stars/bonus", async (c) => {
    const body = await c.req.json<{
      childId?: string;
      weekStart?: string;
      stars?: number;
      reason?: string;
    }>();

    const childId = body.childId ?? "";
    const weekStart = parseWeekParam(body.weekStart);
    const stars = Math.max(1, Math.min(20, Math.floor(Number(body.stars ?? 1) || 1)));
    const reason = (body.reason ?? "Stella bonus!").trim() || "Stella bonus!";

    const child = await c.env.DB.prepare(`SELECT id FROM children WHERE id = ? AND active = 1`)
      .bind(childId)
      .first<{ id: string }>();
    if (!child) {
      return c.json({ error: "Bambino non trovato." }, 404);
    }

    const id = generateId("bs");
    await c.env.DB.prepare(
      `INSERT INTO bonus_stars (id, child_id, week_start, stars, reason) VALUES (?, ?, ?, ?, ?)`
    )
      .bind(id, childId, weekStart, stars, reason)
      .run();

    return c.json({ id }, 201);
  });

  app.delete("/api/admin/stars/bonus/:id", async (c) => {
    const id = c.req.param("id");
    await c.env.DB.prepare(`DELETE FROM bonus_stars WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });

  // Weekly goal claim
  app.post("/api/admin/weekly-goal/claim", async (c) => {
    const body = await c.req.json<{ childId?: string; weekStart?: string }>();
    const childId = body.childId ?? "";
    const weekStart = parseWeekParam(body.weekStart);

    const child = await c.env.DB.prepare(
      `SELECT id, weekly_goal_stars, weekly_reward_text FROM children WHERE id = ? AND active = 1`
    )
      .bind(childId)
      .first<{ id: string; weekly_goal_stars: number; weekly_reward_text: string }>();

    if (!child) {
      return c.json({ error: "Bambino non trovato." }, 404);
    }

    await c.env.DB.prepare(
      `INSERT INTO weekly_goal_claims (id, child_id, week_start, goal_stars, reward_text)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(child_id, week_start) DO NOTHING`
    )
      .bind(generateId("wgc"), childId, weekStart, child.weekly_goal_stars, child.weekly_reward_text)
      .run();

    return c.json({ ok: true });
  });

  app.delete("/api/admin/weekly-goal/claim", async (c) => {
    const body = await c.req.json<{ childId?: string; weekStart?: string }>();
    const childId = body.childId ?? "";
    const weekStart = parseWeekParam(body.weekStart);

    await c.env.DB.prepare(
      `DELETE FROM weekly_goal_claims WHERE child_id = ? AND week_start = ?`
    )
      .bind(childId, weekStart)
      .run();

    return c.json({ ok: true });
  });

  // Monthly goal claim
  app.post("/api/admin/monthly-goal/claim", async (c) => {
    const body = await c.req.json<{ childId?: string; monthKey?: string; weekStart?: string }>();
    const childId = body.childId ?? "";
    const monthKey =
      body.monthKey && /^\d{4}-\d{2}$/.test(body.monthKey)
        ? body.monthKey
        : getMonthKeyForWeek(parseWeekParam(body.weekStart));

    const child = await c.env.DB.prepare(
      `SELECT id, monthly_goal_stars, monthly_reward_text FROM children WHERE id = ? AND active = 1`
    )
      .bind(childId)
      .first<{ id: string; monthly_goal_stars: number; monthly_reward_text: string }>();

    if (!child) {
      return c.json({ error: "Bambino non trovato." }, 404);
    }

    await c.env.DB.prepare(
      `INSERT INTO monthly_goal_claims (id, child_id, month_key, goal_stars, reward_text)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(child_id, month_key) DO NOTHING`
    )
      .bind(
        generateId("mgc"),
        childId,
        monthKey,
        child.monthly_goal_stars,
        child.monthly_reward_text
      )
      .run();

    return c.json({ ok: true });
  });

  app.delete("/api/admin/monthly-goal/claim", async (c) => {
    const body = await c.req.json<{ childId?: string; monthKey?: string; weekStart?: string }>();
    const childId = body.childId ?? "";
    const monthKey =
      body.monthKey && /^\d{4}-\d{2}$/.test(body.monthKey)
        ? body.monthKey
        : getMonthKeyForWeek(parseWeekParam(body.weekStart));

    await c.env.DB.prepare(
      `DELETE FROM monthly_goal_claims WHERE child_id = ? AND month_key = ?`
    )
      .bind(childId, monthKey)
      .run();

    return c.json({ ok: true });
  });

  // Activities library CRUD
  app.post("/api/admin/activities", async (c) => {
    const body = await c.req.json<{ title?: string; category?: CategoryKey; icon?: string }>();
    const title = (body.title ?? "").trim();
    const category: CategoryKey = VALID_CATEGORIES.has(body.category as CategoryKey)
      ? (body.category as CategoryKey)
      : "domestico";
    const icon = (body.icon ?? "star").trim() || "star";

    if (!title) {
      return c.json({ error: "Il titolo dell'attività è obbligatorio." }, 400);
    }

    const maxOrder = await c.env.DB.prepare(
      `SELECT COALESCE(MAX(sort_order), 0) AS max_ord FROM activities`
    ).first<{ max_ord: number }>();

    const id = generateId("act");
    await c.env.DB.prepare(
      `INSERT INTO activities (id, title, category, icon, is_default, active, sort_order)
       VALUES (?, ?, ?, ?, 0, 1, ?)`
    )
      .bind(id, title, category, icon, (maxOrder?.max_ord ?? 0) + 1)
      .run();

    return c.json({ id }, 201);
  });

  app.patch("/api/admin/activities/:id", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<{ title?: string; category?: CategoryKey; icon?: string }>();

    const updates: string[] = [];
    const values: unknown[] = [];

    if (body.title !== undefined) {
      const trimmed = body.title.trim();
      if (!trimmed) return c.json({ error: "Il titolo non può essere vuoto." }, 400);
      updates.push("title = ?");
      values.push(trimmed);
    }
    if (body.category !== undefined && VALID_CATEGORIES.has(body.category)) {
      updates.push("category = ?");
      values.push(body.category);
    }
    if (body.icon !== undefined) {
      updates.push("icon = ?");
      values.push(body.icon.trim() || "star");
    }

    if (updates.length > 0) {
      values.push(id);
      await c.env.DB.prepare(`UPDATE activities SET ${updates.join(", ")} WHERE id = ?`)
        .bind(...values)
        .run();
    }

    return c.json({ ok: true });
  });

  app.delete("/api/admin/activities/:id", async (c) => {
    const id = c.req.param("id");
    await c.env.DB.prepare(`UPDATE activities SET active = 0 WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });

  // Rewards catalog & redemptions
  app.post("/api/admin/rewards", async (c) => {
    const body = await c.req.json<{
      title?: string;
      description?: string;
      costStars?: number;
      icon?: string;
      period?: RewardPeriod;
    }>();

    const title = (body.title ?? "").trim();
    const description = (body.description ?? "").trim();
    const costStars = Math.max(1, Math.min(1000, Math.floor(Number(body.costStars ?? 10) || 10)));
    const icon = (body.icon ?? "gift").trim() || "gift";
    const period: RewardPeriod = VALID_REWARD_PERIODS.has(body.period as RewardPeriod)
      ? (body.period as RewardPeriod)
      : "salvadanaio";

    if (!title) {
      return c.json({ error: "Il titolo del premio è obbligatorio." }, 400);
    }

    const maxOrder = await c.env.DB.prepare(
      `SELECT COALESCE(MAX(sort_order), 0) AS max_ord FROM rewards`
    ).first<{ max_ord: number }>();

    const id = generateId("rew");
    await c.env.DB.prepare(
      `INSERT INTO rewards (id, title, description, cost_stars, icon, period, active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    )
      .bind(id, title, description, costStars, icon, period, (maxOrder?.max_ord ?? 0) + 1)
      .run();

    return c.json({ id }, 201);
  });

  app.patch("/api/admin/rewards/:id", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<{
      title?: string;
      description?: string;
      costStars?: number;
      icon?: string;
      period?: RewardPeriod;
    }>();

    const updates: string[] = [];
    const values: unknown[] = [];

    if (body.title !== undefined) {
      const trimmed = body.title.trim();
      if (!trimmed) return c.json({ error: "Il titolo non può essere vuoto." }, 400);
      updates.push("title = ?");
      values.push(trimmed);
    }
    if (body.description !== undefined) {
      updates.push("description = ?");
      values.push(body.description.trim());
    }
    if (body.costStars !== undefined) {
      updates.push("cost_stars = ?");
      values.push(Math.max(1, Math.min(1000, Math.floor(Number(body.costStars) || 10))));
    }
    if (body.icon !== undefined) {
      updates.push("icon = ?");
      values.push(body.icon.trim() || "gift");
    }
    if (body.period !== undefined && VALID_REWARD_PERIODS.has(body.period)) {
      updates.push("period = ?");
      values.push(body.period);
    }

    if (updates.length > 0) {
      values.push(id);
      await c.env.DB.prepare(`UPDATE rewards SET ${updates.join(", ")} WHERE id = ?`)
        .bind(...values)
        .run();
    }

    return c.json({ ok: true });
  });

  app.delete("/api/admin/rewards/:id", async (c) => {
    const id = c.req.param("id");
    await c.env.DB.prepare(`UPDATE rewards SET active = 0 WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });

  app.post("/api/admin/rewards/redeem", async (c) => {
    const body = await c.req.json<{
      childId?: string;
      rewardId?: string;
      note?: string;
    }>();

    const childId = body.childId ?? "";
    const rewardId = body.rewardId ?? "";
    const note = (body.note ?? "").trim();

    const [child, reward, balance] = await Promise.all([
      c.env.DB.prepare(`SELECT id FROM children WHERE id = ? AND active = 1`)
        .bind(childId)
        .first<{ id: string }>(),
      c.env.DB.prepare(`SELECT id, title, cost_stars FROM rewards WHERE id = ? AND active = 1`)
        .bind(rewardId)
        .first<{ id: string; title: string; cost_stars: number }>(),
      getChildLifetimeBalance(c.env.DB, childId),
    ]);

    if (!child) {
      return c.json({ error: "Bambino non trovato." }, 404);
    }
    if (!reward) {
      return c.json({ error: "Premio non trovato." }, 404);
    }
    if (balance.availableStars < reward.cost_stars) {
      return c.json(
        {
          error: `Stelle insufficienti: servono ${reward.cost_stars} stelle, disponibili ${balance.availableStars}.`,
        },
        400
      );
    }

    const id = generateId("red");
    await c.env.DB.prepare(
      `INSERT INTO reward_redemptions (id, child_id, reward_id, reward_title, stars_spent, note)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, childId, reward.id, reward.title, reward.cost_stars, note)
      .run();

    return c.json({ id }, 201);
  });

  app.delete("/api/admin/rewards/redemptions/:id", async (c) => {
    const id = c.req.param("id");
    await c.env.DB.prepare(`DELETE FROM reward_redemptions WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });

  // Unknown API route -> 404 JSON
  app.all("/api/*", (c) => c.json({ error: "Endpoint API non trovato." }, 404));

  // Fallback to static SPA assets when running in Worker
  app.all("*", async (c) => {
    if (c.env.ASSETS) {
      return c.env.ASSETS.fetch(c.req.raw);
    }
    return c.text("Not found", 404);
  });

  return app;
}

const app = createApp();
export default app;
