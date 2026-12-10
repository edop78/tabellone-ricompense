import { sortByCategoryOrder } from "../shared/constants.ts";
import { addDaysToDateStr, getMonthKeyForWeek } from "../shared/dates.ts";
import type {
  Activity,
  AdminBoardResponse,
  BoardTask,
  BonusStarEntry,
  CategoryKey,
  ChildColorKey,
  ChildProfile,
  ChildWeekSummary,
  GoalClaimItem,
  ParentUser,
  PublicBoardResponse,
  RewardItem,
  RewardPeriod,
  RewardRedemption,
} from "../shared/types.ts";
import { generateId } from "./crypto.ts";
import type { D1Database } from "./types.ts";

interface ChildRow {
  id: string;
  name: string;
  avatar: string;
  color_key: string;
  weekly_goal_stars: number;
  weekly_reward_text: string;
  monthly_goal_stars: number;
  monthly_reward_text: string;
  sort_order: number;
  active: number;
}

interface BoardTaskRow {
  id: string;
  child_id: string;
  week_start: string;
  activity_id: string | null;
  title_snapshot: string;
  category: string;
  icon: string;
  sort_order: number;
}

interface StarEntryRow {
  board_task_id: string;
  child_id: string;
  day_index: number;
}

interface BonusStarRow {
  id: string;
  child_id: string;
  week_start: string;
  stars: number;
  reason: string;
  created_at: string;
}

interface WeeklyGoalClaimRow {
  child_id: string;
  claimed_at: string;
}

interface ActivityRow {
  id: string;
  title: string;
  category: string;
  icon: string;
  is_default: number;
  active: number;
  sort_order: number;
}

interface RewardRow {
  id: string;
  title: string;
  description: string;
  cost_stars: number;
  icon: string;
  period: string;
  active: number;
  sort_order: number;
}

interface RedemptionRow {
  id: string;
  child_id: string;
  child_name: string | null;
  reward_id: string | null;
  reward_title: string;
  stars_spent: number;
  note: string;
  redeemed_at: string;
}

const STARTER_ACTIVITY_IDS = [
  "act_mat_04", // Lavarmi i denti
  "act_mat_03", // Rifare il letto
  "act_pas_01", // Mangiare le verdure
  "act_scu_07", // Fare i compiti
  "act_dom_13", // Riordinare i miei giocattoli
  "act_soc_12", // Dire PER FAVORE e GRAZIE
];

function mapChild(row: ChildRow): ChildProfile {
  return {
    id: row.id,
    name: row.name,
    avatar: row.avatar,
    colorKey: row.color_key as ChildColorKey,
    weeklyGoalStars: row.weekly_goal_stars,
    weeklyRewardText: row.weekly_reward_text,
    monthlyGoalStars: row.monthly_goal_stars,
    monthlyRewardText: row.monthly_reward_text,
    sortOrder: row.sort_order,
    active: row.active === 1,
  };
}

function mapActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    title: row.title,
    category: row.category as CategoryKey,
    icon: row.icon,
    isDefault: row.is_default === 1,
    active: row.active === 1,
    sortOrder: row.sort_order,
  };
}

function mapReward(row: RewardRow): RewardItem {
  const period: RewardPeriod =
    row.period === "weekly" || row.period === "monthly" ? row.period : "salvadanaio";
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    costStars: row.cost_stars,
    icon: row.icon,
    period,
    active: row.active === 1,
    sortOrder: row.sort_order,
  };
}

export async function seedStarterTasksForChild(
  db: D1Database,
  childId: string,
  weekStart: string
): Promise<void> {
  const placeholders = STARTER_ACTIVITY_IDS.map(() => "?").join(", ");
  const { results } = await db
    .prepare(
      `SELECT id, title, category, icon, sort_order FROM activities WHERE active = 1 AND id IN (${placeholders}) ORDER BY sort_order ASC`
    )
    .bind(...STARTER_ACTIVITY_IDS)
    .all<ActivityRow>();

  if (results.length === 0) return;

  const stmts = results.map((act, idx) =>
    db
      .prepare(
        `INSERT INTO board_tasks (id, child_id, week_start, activity_id, title_snapshot, category, icon, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(generateId("bt"), childId, weekStart, act.id, act.title, act.category, act.icon, idx)
  );
  await db.batch(stmts);
}

export async function ensureWeekBoardMaterialized(
  db: D1Database,
  childId: string,
  weekStart: string
): Promise<void> {
  const existing = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM board_tasks WHERE child_id = ? AND week_start = ?`)
    .bind(childId, weekStart)
    .first<{ cnt: number }>();

  if ((existing?.cnt ?? 0) > 0) return;

  const latestPrev = await db
    .prepare(
      `SELECT week_start FROM board_tasks WHERE child_id = ? AND week_start < ? ORDER BY week_start DESC LIMIT 1`
    )
    .bind(childId, weekStart)
    .first<{ week_start: string }>();

  if (!latestPrev) return;

  const { results: prevTasks } = await db
    .prepare(
      `SELECT activity_id, title_snapshot, category, icon, sort_order
       FROM board_tasks
       WHERE child_id = ? AND week_start = ?
       ORDER BY sort_order ASC, created_at ASC`
    )
    .bind(childId, latestPrev.week_start)
    .all<BoardTaskRow>();

  if (prevTasks.length === 0) return;

  const stmts = prevTasks.map((t, idx) =>
    db
      .prepare(
        `INSERT INTO board_tasks (id, child_id, week_start, activity_id, title_snapshot, category, icon, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        generateId("bt"),
        childId,
        weekStart,
        t.activity_id,
        t.title_snapshot,
        t.category,
        t.icon,
        idx
      )
  );
  await db.batch(stmts);
}

async function getTasksForChildReadOnly(
  db: D1Database,
  childId: string,
  weekStart: string
): Promise<BoardTaskRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, child_id, week_start, activity_id, title_snapshot, category, icon, sort_order
       FROM board_tasks
       WHERE child_id = ? AND week_start = ?
       ORDER BY sort_order ASC, created_at ASC`
    )
    .bind(childId, weekStart)
    .all<BoardTaskRow>();

  if (results.length > 0) return results;

  const latestPrev = await db
    .prepare(
      `SELECT week_start FROM board_tasks WHERE child_id = ? AND week_start < ? ORDER BY week_start DESC LIMIT 1`
    )
    .bind(childId, weekStart)
    .first<{ week_start: string }>();

  if (!latestPrev) return [];

  const { results: inherited } = await db
    .prepare(
      `SELECT id, child_id, week_start, activity_id, title_snapshot, category, icon, sort_order
       FROM board_tasks
       WHERE child_id = ? AND week_start = ?
       ORDER BY sort_order ASC, created_at ASC`
    )
    .bind(childId, latestPrev.week_start)
    .all<BoardTaskRow>();

  return inherited.map((row) => ({
    ...row,
    id: `tpl_${row.id}`,
    week_start: weekStart,
  }));
}

export async function getChildLifetimeBalance(
  db: D1Database,
  childId: string
): Promise<{ totalEarnedStars: number; totalSpentStars: number; availableStars: number }> {
  const [gridRow, bonusRow, spentRow] = await Promise.all([
    db
      .prepare(`SELECT COUNT(*) AS cnt FROM star_entries WHERE child_id = ?`)
      .bind(childId)
      .first<{ cnt: number }>(),
    db
      .prepare(`SELECT COALESCE(SUM(stars), 0) AS total FROM bonus_stars WHERE child_id = ?`)
      .bind(childId)
      .first<{ total: number }>(),
    db
      .prepare(`SELECT COALESCE(SUM(stars_spent), 0) AS total FROM reward_redemptions WHERE child_id = ?`)
      .bind(childId)
      .first<{ total: number }>(),
  ]);

  const totalEarnedStars = (gridRow?.cnt ?? 0) + (bonusRow?.total ?? 0);
  const totalSpentStars = spentRow?.total ?? 0;
  return {
    totalEarnedStars,
    totalSpentStars,
    availableStars: Math.max(0, totalEarnedStars - totalSpentStars),
  };
}

export async function buildPublicBoard(
  db: D1Database,
  weekStart: string,
  materializeForAdmin = false
): Promise<PublicBoardResponse> {
  const settings = await db
    .prepare(`SELECT family_name, public_token FROM family_settings WHERE id = 1`)
    .first<{ family_name: string; public_token: string }>();

  const monthKey = getMonthKeyForWeek(weekStart);
  const monthPrefix = `${monthKey}-`;
  const monthQueryStart = addDaysToDateStr(`${monthKey}-01`, -7);
  const monthQueryEnd = addDaysToDateStr(`${monthKey}-28`, 7);

  const { results: childRows } = await db
    .prepare(
      `SELECT id, name, avatar, color_key, weekly_goal_stars, weekly_reward_text,
              monthly_goal_stars, monthly_reward_text, sort_order, active
       FROM children
       WHERE active = 1
       ORDER BY sort_order ASC, created_at ASC`
    )
    .all<ChildRow>();

  if (materializeForAdmin) {
    for (const c of childRows) {
      await ensureWeekBoardMaterialized(db, c.id, weekStart);
    }
  }

  const [
    { results: starRows },
    { results: bonusRows },
    { results: claimRows },
    { results: monthlyClaimRows },
    { results: monthStarRows },
    { results: monthBonusRows },
    { results: gridTotals },
    { results: bonusTotals },
    { results: spentTotals },
    { results: rewardRows },
    { results: redemptionRows },
    { results: weeklyClaimHistoryRows },
    { results: monthlyClaimHistoryRows },
  ] = await Promise.all([
    db
      .prepare(`SELECT board_task_id, child_id, day_index FROM star_entries WHERE week_start = ?`)
      .bind(weekStart)
      .all<StarEntryRow>(),
    db
      .prepare(
        `SELECT id, child_id, week_start, stars, reason, created_at
         FROM bonus_stars WHERE week_start = ? ORDER BY created_at DESC`
      )
      .bind(weekStart)
      .all<BonusStarRow>(),
    db
      .prepare(`SELECT child_id, claimed_at FROM weekly_goal_claims WHERE week_start = ?`)
      .bind(weekStart)
      .all<WeeklyGoalClaimRow>(),
    db
      .prepare(`SELECT child_id, claimed_at FROM monthly_goal_claims WHERE month_key = ?`)
      .bind(monthKey)
      .all<WeeklyGoalClaimRow>(),
    db
      .prepare(
        `SELECT child_id, week_start, day_index FROM star_entries
         WHERE week_start >= ? AND week_start <= ?`
      )
      .bind(monthQueryStart, monthQueryEnd)
      .all<{ child_id: string; week_start: string; day_index: number }>(),
    db
      .prepare(
        `SELECT child_id, week_start, stars FROM bonus_stars
         WHERE week_start >= ? AND week_start <= ?`
      )
      .bind(monthQueryStart, monthQueryEnd)
      .all<{ child_id: string; week_start: string; stars: number }>(),
    db
      .prepare(`SELECT child_id, COUNT(*) AS cnt FROM star_entries GROUP BY child_id`)
      .all<{ child_id: string; cnt: number }>(),
    db
      .prepare(`SELECT child_id, COALESCE(SUM(stars), 0) AS total FROM bonus_stars GROUP BY child_id`)
      .all<{ child_id: string; total: number }>(),
    db
      .prepare(
        `SELECT child_id, COALESCE(SUM(stars_spent), 0) AS total FROM reward_redemptions GROUP BY child_id`
      )
      .all<{ child_id: string; total: number }>(),
    db
      .prepare(
        `SELECT id, title, description, cost_stars, icon, period, active, sort_order
         FROM rewards WHERE active = 1 ORDER BY sort_order ASC, cost_stars ASC`
      )
      .all<RewardRow>(),
    db
      .prepare(
        `SELECT r.id, r.child_id, c.name AS child_name, r.reward_id, r.reward_title, r.stars_spent, r.note, r.redeemed_at
         FROM reward_redemptions r
         LEFT JOIN children c ON c.id = r.child_id
         ORDER BY r.redeemed_at DESC
         LIMIT 25`
      )
      .all<RedemptionRow>(),
    db
      .prepare(
        `SELECT w.id, w.child_id, c.name AS child_name, w.week_start AS period_key, w.goal_stars, w.reward_text, w.claimed_at
         FROM weekly_goal_claims w
         LEFT JOIN children c ON c.id = w.child_id
         ORDER BY w.claimed_at DESC
         LIMIT 20`
      )
      .all<{
        id: string;
        child_id: string;
        child_name: string | null;
        period_key: string;
        goal_stars: number;
        reward_text: string;
        claimed_at: string;
      }>(),
    db
      .prepare(
        `SELECT m.id, m.child_id, c.name AS child_name, m.month_key AS period_key, m.goal_stars, m.reward_text, m.claimed_at
         FROM monthly_goal_claims m
         LEFT JOIN children c ON c.id = m.child_id
         ORDER BY m.claimed_at DESC
         LIMIT 20`
      )
      .all<{
        id: string;
        child_id: string;
        child_name: string | null;
        period_key: string;
        goal_stars: number;
        reward_text: string;
        claimed_at: string;
      }>(),
  ]);

  const starsByTask = new Map<string, number[]>();
  for (const s of starRows) {
    const arr = starsByTask.get(s.board_task_id) ?? [];
    arr.push(s.day_index);
    starsByTask.set(s.board_task_id, arr);
  }

  const bonusByChild = new Map<string, BonusStarEntry[]>();
  for (const b of bonusRows) {
    const arr = bonusByChild.get(b.child_id) ?? [];
    arr.push({
      id: b.id,
      childId: b.child_id,
      weekStart: b.week_start,
      stars: b.stars,
      reason: b.reason,
      createdAt: b.created_at,
    });
    bonusByChild.set(b.child_id, arr);
  }

  const claimByChild = new Map<string, string>();
  for (const cl of claimRows) {
    claimByChild.set(cl.child_id, cl.claimed_at);
  }

  const monthlyClaimByChild = new Map<string, string>();
  for (const cl of monthlyClaimRows) {
    monthlyClaimByChild.set(cl.child_id, cl.claimed_at);
  }

  const monthStarsByChild = new Map<string, number>();
  for (const s of monthStarRows) {
    const exactDate = addDaysToDateStr(s.week_start, s.day_index);
    if (exactDate.startsWith(monthPrefix)) {
      monthStarsByChild.set(s.child_id, (monthStarsByChild.get(s.child_id) ?? 0) + 1);
    }
  }
  for (const b of monthBonusRows) {
    if (getMonthKeyForWeek(b.week_start) === monthKey) {
      monthStarsByChild.set(b.child_id, (monthStarsByChild.get(b.child_id) ?? 0) + b.stars);
    }
  }

  const gridTotalMap = new Map(gridTotals.map((r) => [r.child_id, r.cnt]));
  const bonusTotalMap = new Map(bonusTotals.map((r) => [r.child_id, r.total]));
  const spentTotalMap = new Map(spentTotals.map((r) => [r.child_id, r.total]));

  const children: ChildWeekSummary[] = [];
  for (const cRow of childRows) {
    const taskRows = await getTasksForChildReadOnly(db, cRow.id, weekStart);
    const tasks: BoardTask[] = sortByCategoryOrder(
      taskRows.map((t) => ({
        id: t.id,
        childId: t.child_id,
        weekStart: t.week_start,
        activityId: t.activity_id,
        title: t.title_snapshot,
        category: t.category as CategoryKey,
        icon: t.icon,
        sortOrder: t.sort_order,
        earnedDays: (starsByTask.get(t.id) ?? []).sort((a, b) => a - b),
      }))
    );

    const weekGridStars = tasks.reduce((sum, t) => sum + t.earnedDays.length, 0);
    const childBonus = bonusByChild.get(cRow.id) ?? [];
    const weekBonusStars = childBonus.reduce((sum, b) => sum + b.stars, 0);
    const totalEarnedStars = (gridTotalMap.get(cRow.id) ?? 0) + (bonusTotalMap.get(cRow.id) ?? 0);
    const totalSpentStars = spentTotalMap.get(cRow.id) ?? 0;

    children.push({
      child: mapChild(cRow),
      tasks,
      bonusStars: childBonus,
      weekGridStars,
      weekBonusStars,
      weekTotalStars: weekGridStars + weekBonusStars,
      weeklyGoalClaimedAt: claimByChild.get(cRow.id) ?? null,
      monthKey,
      monthTotalStars: monthStarsByChild.get(cRow.id) ?? 0,
      monthlyGoalClaimedAt: monthlyClaimByChild.get(cRow.id) ?? null,
      totalEarnedStars,
      totalSpentStars,
      availableStars: Math.max(0, totalEarnedStars - totalSpentStars),
    });
  }

  const recentRedemptions: RewardRedemption[] = redemptionRows.map((r) => ({
    id: r.id,
    childId: r.child_id,
    childName: r.child_name ?? "Bambino",
    rewardId: r.reward_id,
    rewardTitle: r.reward_title,
    starsSpent: r.stars_spent,
    note: r.note,
    redeemedAt: r.redeemed_at,
  }));

  const recentGoalClaims: GoalClaimItem[] = [
    ...weeklyClaimHistoryRows.map((w) => ({
      id: w.id,
      type: "weekly" as const,
      childId: w.child_id,
      childName: w.child_name ?? "Bambino",
      periodKey: w.period_key,
      goalStars: w.goal_stars,
      rewardText: w.reward_text,
      claimedAt: w.claimed_at,
    })),
    ...monthlyClaimHistoryRows.map((m) => ({
      id: m.id,
      type: "monthly" as const,
      childId: m.child_id,
      childName: m.child_name ?? "Bambino",
      periodKey: m.period_key,
      goalStars: m.goal_stars,
      rewardText: m.reward_text,
      claimedAt: m.claimed_at,
    })),
  ]
    .sort((a, b) => b.claimedAt.localeCompare(a.claimedAt))
    .slice(0, 25);

  return {
    familyName: settings?.family_name ?? "La Nostra Famiglia",
    weekStart,
    children,
    rewards: rewardRows.map(mapReward),
    recentRedemptions,
    recentGoalClaims,
  };
}

export async function buildAdminBoard(
  db: D1Database,
  weekStart: string,
  currentParent: ParentUser
): Promise<AdminBoardResponse> {
  const base = await buildPublicBoard(db, weekStart, true);

  const [settings, { results: parentRows }, { results: activityRows }] = await Promise.all([
    db
      .prepare(`SELECT family_name, public_token FROM family_settings WHERE id = 1`)
      .first<{ family_name: string; public_token: string }>(),
    db
      .prepare(`SELECT id, name, email, created_at FROM parents ORDER BY created_at ASC`)
      .all<{ id: string; name: string; email: string; created_at: string }>(),
    db
      .prepare(
        `SELECT id, title, category, icon, is_default, active, sort_order
         FROM activities WHERE active = 1 ORDER BY sort_order ASC, title ASC`
      )
      .all<ActivityRow>(),
  ]);

  return {
    ...base,
    publicToken: settings?.public_token ?? "",
    currentParent,
    parents: parentRows.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      createdAt: p.created_at,
    })),
    activities: sortByCategoryOrder(activityRows.map(mapActivity)),
  };
}
