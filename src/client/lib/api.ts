import type {
  AdminBoardResponse,
  CategoryKey,
  ChildColorKey,
  ParentUser,
  PublicBoardResponse,
  RewardPeriod,
} from "../../shared/types.ts";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const contentType = res.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json") ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(data?.error ?? `Errore HTTP ${res.status}`, res.status);
  }
  return data as T;
}

export const api = {
  getAuthStatus: () =>
    request<{ initialized: boolean; parent: ParentUser | null }>("/api/auth/status"),

  setupFirstParent: (payload: {
    name: string;
    email: string;
    password: string;
    familyName: string;
  }) =>
    request<{ parent: ParentUser; publicToken: string }>("/api/auth/setup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ parent: ParentUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  getPublicBoard: (token: string, week: string) =>
    request<PublicBoardResponse>(
      `/api/public/board/${encodeURIComponent(token)}?week=${encodeURIComponent(week)}`
    ),

  getAdminBoard: (week: string) =>
    request<AdminBoardResponse>(`/api/admin/board?week=${encodeURIComponent(week)}`),

  updateFamily: (familyName: string) =>
    request<{ familyName: string }>("/api/admin/family", {
      method: "PATCH",
      body: JSON.stringify({ familyName }),
    }),

  regeneratePublicToken: () =>
    request<{ publicToken: string }>("/api/admin/family/regenerate-token", {
      method: "POST",
    }),

  createParent: (payload: { name: string; email: string; password: string }) =>
    request<{ id: string; name: string; email: string }>("/api/admin/parents", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteParent: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/parents/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>("/api/admin/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createChild: (payload: {
    name: string;
    avatar: string;
    colorKey: ChildColorKey;
    weeklyGoalStars: number;
    weeklyRewardText: string;
    monthlyGoalStars: number;
    monthlyRewardText: string;
    weekStart: string;
    starterPreset?: boolean;
  }) =>
    request<{ id: string }>("/api/admin/children", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateChild: (
    id: string,
    payload: Partial<{
      name: string;
      avatar: string;
      colorKey: ChildColorKey;
      weeklyGoalStars: number;
      weeklyRewardText: string;
      monthlyGoalStars: number;
      monthlyRewardText: string;
    }>
  ) =>
    request<{ ok: boolean }>(`/api/admin/children/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteChild: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/children/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  addBoardTask: (payload: {
    childId: string;
    weekStart: string;
    activityId?: string;
    title?: string;
    category?: CategoryKey;
    icon?: string;
  }) =>
    request<{ id: string }>("/api/admin/board/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteBoardTask: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/board/tasks/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  reorderBoardTasks: (taskIds: string[]) =>
    request<{ ok: boolean }>("/api/admin/board/tasks/reorder", {
      method: "POST",
      body: JSON.stringify({ taskIds }),
    }),

  toggleStar: (boardTaskId: string, dayIndex: number) =>
    request<{ earned: boolean }>("/api/admin/stars/toggle", {
      method: "POST",
      body: JSON.stringify({ boardTaskId, dayIndex }),
    }),

  addBonusStars: (payload: {
    childId: string;
    weekStart: string;
    stars: number;
    reason: string;
  }) =>
    request<{ id: string }>("/api/admin/stars/bonus", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteBonusStar: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/stars/bonus/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  claimWeeklyGoal: (childId: string, weekStart: string) =>
    request<{ ok: boolean }>("/api/admin/weekly-goal/claim", {
      method: "POST",
      body: JSON.stringify({ childId, weekStart }),
    }),

  unclaimWeeklyGoal: (childId: string, weekStart: string) =>
    request<{ ok: boolean }>("/api/admin/weekly-goal/claim", {
      method: "DELETE",
      body: JSON.stringify({ childId, weekStart }),
    }),

  claimMonthlyGoal: (childId: string, monthKey: string) =>
    request<{ ok: boolean }>("/api/admin/monthly-goal/claim", {
      method: "POST",
      body: JSON.stringify({ childId, monthKey }),
    }),

  unclaimMonthlyGoal: (childId: string, monthKey: string) =>
    request<{ ok: boolean }>("/api/admin/monthly-goal/claim", {
      method: "DELETE",
      body: JSON.stringify({ childId, monthKey }),
    }),

  createActivity: (payload: { title: string; category: CategoryKey; icon: string }) =>
    request<{ id: string }>("/api/admin/activities", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateActivity: (
    id: string,
    payload: Partial<{ title: string; category: CategoryKey; icon: string }>
  ) =>
    request<{ ok: boolean }>(`/api/admin/activities/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteActivity: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/activities/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  createReward: (payload: {
    title: string;
    description: string;
    costStars: number;
    icon: string;
    period: RewardPeriod;
  }) =>
    request<{ id: string }>("/api/admin/rewards", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateReward: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      costStars: number;
      icon: string;
      period: RewardPeriod;
    }>
  ) =>
    request<{ ok: boolean }>(`/api/admin/rewards/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteReward: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/rewards/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  redeemReward: (payload: { childId: string; rewardId: string; note?: string }) =>
    request<{ id: string }>("/api/admin/rewards/redeem", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteRedemption: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/rewards/redemptions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
