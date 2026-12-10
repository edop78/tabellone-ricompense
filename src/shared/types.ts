export type CategoryKey =
  | "mattina"
  | "pasti"
  | "scuola"
  | "sera"
  | "bagno"
  | "domestico"
  | "sociale";

export type ChildColorKey = "amber" | "sky" | "rose" | "violet" | "emerald";

export interface ParentUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface FamilySettings {
  familyName: string;
  publicToken: string;
}

export interface Activity {
  id: string;
  title: string;
  category: CategoryKey;
  icon: string;
  isDefault: boolean;
  active: boolean;
  sortOrder: number;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatar: string;
  colorKey: ChildColorKey;
  weeklyGoalStars: number;
  weeklyRewardText: string;
  monthlyGoalStars: number;
  monthlyRewardText: string;
  sortOrder: number;
  active: boolean;
}

export interface BoardTask {
  id: string;
  childId: string;
  weekStart: string;
  activityId: string | null;
  title: string;
  category: CategoryKey;
  icon: string;
  sortOrder: number;
  /** Days 0 (Lun) .. 6 (Dom) where the star is earned */
  earnedDays: number[];
}

export interface BonusStarEntry {
  id: string;
  childId: string;
  weekStart: string;
  stars: number;
  reason: string;
  createdAt: string;
}

export interface ChildWeekSummary {
  child: ChildProfile;
  tasks: BoardTask[];
  bonusStars: BonusStarEntry[];
  weekGridStars: number;
  weekBonusStars: number;
  weekTotalStars: number;
  weeklyGoalClaimedAt: string | null;
  monthKey: string;
  monthTotalStars: number;
  monthlyGoalClaimedAt: string | null;
  /** Lifetime stats across all weeks */
  totalEarnedStars: number;
  totalSpentStars: number;
  availableStars: number;
}

export type RewardPeriod = "weekly" | "monthly" | "salvadanaio";

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costStars: number;
  icon: string;
  period: RewardPeriod;
  active: boolean;
  sortOrder: number;
}

export interface RewardRedemption {
  id: string;
  childId: string;
  childName?: string;
  rewardId: string | null;
  rewardTitle: string;
  starsSpent: number;
  note: string;
  redeemedAt: string;
}

export interface GoalClaimItem {
  id: string;
  type: "weekly" | "monthly";
  childId: string;
  childName: string;
  periodKey: string;
  goalStars: number;
  rewardText: string;
  claimedAt: string;
}

export interface PublicBoardResponse {
  familyName: string;
  weekStart: string;
  children: ChildWeekSummary[];
  rewards: RewardItem[];
  recentRedemptions: RewardRedemption[];
  recentGoalClaims: GoalClaimItem[];
}

export interface AdminBoardResponse extends PublicBoardResponse {
  publicToken: string;
  currentParent: ParentUser;
  parents: ParentUser[];
  activities: Activity[];
}
