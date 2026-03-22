/**
 * ULID generator — Universally Unique Lexicographically Sortable Identifier
 * 26 characters: 10 timestamp (48-bit ms) + 16 random (80-bit)
 * Crockford Base32 encoding, monotonically sortable
 */

const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const ENCODING_LEN = ENCODING.length;

function encodeTime(time: number, length: number): string {
  let str = "";
  for (let i = length; i > 0; i--) {
    const mod = time % ENCODING_LEN;
    str = ENCODING[mod]! + str;
    time = (time - mod) / ENCODING_LEN;
  }
  return str;
}

function encodeRandom(length: number): string {
  let str = "";
  for (let i = 0; i < length; i++) {
    const rand = Math.floor(Math.random() * ENCODING_LEN);
    str += ENCODING[rand]!;
  }
  return str;
}

export function ulid(): string {
  const time = Date.now();
  return encodeTime(time, 10) + encodeRandom(16);
}
