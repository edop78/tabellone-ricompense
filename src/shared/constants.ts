import type { CategoryKey, ChildColorKey } from "./types.ts";

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  shortLabel: string;
  badgeBg: string;
  tileBg: string;
  softBg: string;
  textColor: string;
  borderColor: string;
}

export const CATEGORIES: Record<CategoryKey, CategoryMeta> = {
  mattina: {
    key: "mattina",
    label: "Mattina",
    shortLabel: "Mattina",
    badgeBg: "#5b2c91",
    tileBg: "#5b2c91",
    softBg: "#f3e8ff",
    textColor: "#4c1d95",
    borderColor: "#c084fc",
  },
  pasti: {
    key: "pasti",
    label: "Pasti",
    shortLabel: "Pasti",
    badgeBg: "#ca8a04",
    tileBg: "#d99b07",
    softBg: "#fef9c3",
    textColor: "#854d0e",
    borderColor: "#facc15",
  },
  scuola: {
    key: "scuola",
    label: "Scuola e Attività",
    shortLabel: "Scuola",
    badgeBg: "#0f766e",
    tileBg: "#0d9488",
    softBg: "#ccfbf1",
    textColor: "#115e59",
    borderColor: "#2dd4bf",
  },
  sera: {
    key: "sera",
    label: "Sera e Nanna",
    shortLabel: "Sera",
    badgeBg: "#ea580c",
    tileBg: "#ea580c",
    softBg: "#ffedd5",
    textColor: "#9a3412",
    borderColor: "#fb923c",
  },
  bagno: {
    key: "bagno",
    label: "Bagno e Igiene",
    shortLabel: "Bagno",
    badgeBg: "#dc2626",
    tileBg: "#dc2626",
    softBg: "#fee2e2",
    textColor: "#991b1b",
    borderColor: "#f87171",
  },
  domestico: {
    key: "domestico",
    label: "Faccende Domestiche",
    shortLabel: "Casa",
    badgeBg: "#2563eb",
    tileBg: "#1d4ed8",
    softBg: "#dbeafe",
    textColor: "#1e40af",
    borderColor: "#60a5fa",
  },
  sociale: {
    key: "sociale",
    label: "Comportamento Sociale",
    shortLabel: "Sociale",
    badgeBg: "#c026d3",
    tileBg: "#a21caf",
    softBg: "#fae8ff",
    textColor: "#86198f",
    borderColor: "#e879f9",
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  CATEGORIES.mattina,
  CATEGORIES.pasti,
  CATEGORIES.scuola,
  CATEGORIES.domestico,
  CATEGORIES.sociale,
  CATEGORIES.bagno,
  CATEGORIES.sera,
];

export const CATEGORY_ORDER: Record<CategoryKey, number> = {
  mattina: 0,
  pasti: 1,
  scuola: 2,
  domestico: 3,
  sociale: 4,
  bagno: 5,
  sera: 6,
};

export function sortByCategoryOrder<
  T extends { category: CategoryKey; sortOrder?: number; title?: string },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const catDiff = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99);
    if (catDiff !== 0) return catDiff;
    const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return (a.title ?? "").localeCompare(b.title ?? "", "it");
  });
}

export interface ChildColorMeta {
  key: ChildColorKey;
  label: string;
  starFill: string;
  starStroke: string;
  pillBg: string;
  pillText: string;
  ring: string;
}

export const CHILD_COLORS: Record<ChildColorKey, ChildColorMeta> = {
  amber: {
    key: "amber",
    label: "Giallo Stella",
    starFill: "#fbbf24",
    starStroke: "#d97706",
    pillBg: "#fef3c7",
    pillText: "#92400e",
    ring: "#f59e0b",
  },
  sky: {
    key: "sky",
    label: "Azzurro Cielo",
    starFill: "#38bdf8",
    starStroke: "#0284c7",
    pillBg: "#e0f2fe",
    pillText: "#075985",
    ring: "#0ea5e9",
  },
  rose: {
    key: "rose",
    label: "Rosso Corallo",
    starFill: "#fb7185",
    starStroke: "#e11d48",
    pillBg: "#ffe4e6",
    pillText: "#9f1239",
    ring: "#f43f5e",
  },
  violet: {
    key: "violet",
    label: "Viola Magico",
    starFill: "#a78bfa",
    starStroke: "#7c3aed",
    pillBg: "#ede9fe",
    pillText: "#5b21b6",
    ring: "#8b5cf6",
  },
  emerald: {
    key: "emerald",
    label: "Verde Bosco",
    starFill: "#34d399",
    starStroke: "#059669",
    pillBg: "#d1fae5",
    pillText: "#065f46",
    ring: "#10b981",
  },
};

export const CHILD_AVATARS = ["🐼", "🦁", "🐰", "🦊", "🐻", "🦄", "🐸", "🐨", "🐯", "🦖"];

export const REWARD_ICONS = [
  { key: "gift", label: "Regalo" },
  { key: "tv", label: "Cartoni / TV" },
  { key: "clapperboard", label: "Cinema" },
  { key: "ice-cream-cone", label: "Gelato" },
  { key: "gamepad-2", label: "Videogioco" },
  { key: "bike", label: "Bici / Parco" },
  { key: "book-open", label: "Libro" },
  { key: "pizza", label: "Pizza" },
  { key: "sparkles", label: "Sorpresa" },
];
