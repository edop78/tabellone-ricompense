import { describe, expect, it } from "vitest";
import { sortByCategoryOrder } from "../src/shared/constants.ts";
import type { CategoryKey } from "../src/shared/types.ts";

describe("board task category sorting", () => {
  it("places mattina first and sera last regardless of insertion order", () => {
    const input: Array<{ title: string; category: CategoryKey; sortOrder: number }> = [
      { title: "Andare a letto presto", category: "sera", sortOrder: 0 },
      { title: "Apparecchiare la tavola", category: "domestico", sortOrder: 1 },
      { title: "Fare i compiti", category: "scuola", sortOrder: 2 },
      { title: "Lavarmi i denti", category: "mattina", sortOrder: 3 },
      { title: "Mangiare le verdure", category: "pasti", sortOrder: 4 },
      { title: "Dire grazie", category: "sociale", sortOrder: 5 },
      { title: "Lavarmi le mani", category: "bagno", sortOrder: 6 },
    ];

    const sorted = sortByCategoryOrder(input);
    expect(sorted.map((t) => t.category)).toEqual([
      "mattina",
      "pasti",
      "scuola",
      "domestico",
      "sociale",
      "bagno",
      "sera",
    ]);
  });

  it("groups manually added activities (high sortOrder) together with their category", () => {
    const input: Array<{ title: string; category: CategoryKey; sortOrder: number }> = [
      { title: "Lavarmi i denti", category: "mattina", sortOrder: 1 },
      { title: "Mangiare le verdure", category: "pasti", sortOrder: 11 },
      { title: "Andare a letto presto", category: "sera", sortOrder: 33 },
      { title: "Preparare lo zaino (custom)", category: "mattina", sortOrder: 85 },
      { title: "Bere tisana (custom)", category: "sera", sortOrder: 86 },
    ];

    const sorted = sortByCategoryOrder(input);
    expect(sorted.map((t) => t.title)).toEqual([
      "Lavarmi i denti",
      "Preparare lo zaino (custom)",
      "Mangiare le verdure",
      "Andare a letto presto",
      "Bere tisana (custom)",
    ]);
  });
});
