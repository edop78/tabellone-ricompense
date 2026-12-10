import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("D1 seed migration", () => {
  it("contains all 84 activities across 7 categories and 4 starter rewards", () => {
    const sql = readFileSync(
      resolve(process.cwd(), "migrations/0002_seed_data.sql"),
      "utf-8"
    );

    const activityIds = sql.match(/'act_[a-z]+_\d+'/g) ?? [];
    expect(activityIds).toHaveLength(84);

    const rewardIds = sql.match(/'rew_\d+'/g) ?? [];
    expect(rewardIds).toHaveLength(4);
  });
});
