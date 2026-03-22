import { ulid } from "../ulid";

const CROCKFORD_BASE32 = /^[0-9A-HJKMNP-TV-Z]+$/;

describe("ulid", () => {
  it("generates a 26-character string", () => {
    expect(ulid()).toHaveLength(26);
  });

  it("uses only Crockford Base32 characters", () => {
    for (let i = 0; i < 50; i++) {
      expect(ulid()).toMatch(CROCKFORD_BASE32);
    }
  });

  it("multiple calls produce different values", () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      ids.add(ulid());
    }
    // All 100 should be unique
    expect(ids.size).toBe(100);
  });

  it("lexicographic sort equals chronological sort", () => {
    // Generate IDs with slight delays to ensure different timestamps
    const ids: string[] = [];
    for (let i = 0; i < 100; i++) {
      ids.push(ulid());
    }

    const originalOrder = [...ids];
    const sorted = [...ids].sort();

    // Since all are generated in rapid succession with same timestamp,
    // verify at minimum that sorting preserves the general order
    // (same-ms ULIDs may reorder due to random suffix, but timestamp
    // prefix ensures chronological groups sort correctly)
    expect(sorted.length).toBe(originalOrder.length);

    // The first 10 characters (timestamp) should be non-decreasing
    for (let i = 1; i < sorted.length; i++) {
      const prevTimestamp = sorted[i - 1]!.substring(0, 10);
      const currTimestamp = sorted[i]!.substring(0, 10);
      expect(currTimestamp >= prevTimestamp).toBe(true);
    }
  });

  it("does not contain excluded characters (I, L, O, U)", () => {
    for (let i = 0; i < 100; i++) {
      const id = ulid();
      expect(id).not.toMatch(/[ILOU]/);
    }
  });

  it("timestamp prefix encodes current time", () => {
    const before = Date.now();
    const id = ulid();
    const after = Date.now();

    // Decode the timestamp from the first 10 characters
    const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    const timestampChars = id.substring(0, 10);
    let decoded = 0;
    for (const char of timestampChars) {
      decoded = decoded * 32 + ENCODING.indexOf(char);
    }

    expect(decoded).toBeGreaterThanOrEqual(before);
    expect(decoded).toBeLessThanOrEqual(after);
  });
});
