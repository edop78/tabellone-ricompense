import { describe, expect, it } from "vitest";
import {
  generatePublicToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "../src/worker/crypto.ts";

describe("crypto utilities", () => {
  it("hashes and verifies passwords with PBKDF2", async () => {
    const hash = await hashPassword("Segreta123!");
    expect(hash.startsWith("pbkdf2_sha256$100000$")).toBe(true);
    expect(await verifyPassword("Segreta123!", hash)).toBe(true);
    expect(await verifyPassword("Sbagliata", hash)).toBe(false);
  });

  it("produces deterministic sha256 hex digests and unique public tokens", async () => {
    const a = await sha256Hex("token-test");
    const b = await sha256Hex("token-test");
    expect(a).toBe(b);
    expect(a).toHaveLength(64);

    const t1 = generatePublicToken(14);
    const t2 = generatePublicToken(14);
    expect(t1).not.toBe(t2);
    expect(/^[A-Za-z0-9_-]+$/.test(t1)).toBe(true);
  });
});
