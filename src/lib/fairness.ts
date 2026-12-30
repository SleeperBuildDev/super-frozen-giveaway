import type { BattleRound, BattleSide, DrawResult, SquadMember } from '../types/giveaway.ts';

// Tonight Dec 31, 2026 00:00:00 MMT (UTC+06:30) === 2026-12-30T17:30:00.000Z
export const DEFAULT_TARGET_DRAW_AT_MS = Date.parse('2026-12-31T00:00:00+06:30');

// Standard FIPS 180-4 SHA-256 constants (deterministic pure-JS fallback + sync battle PRNG)
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rightRotate(value: number, amount: number): number {
  return (value >>> amount) | (value << (32 - amount));
}

/**
 * Synchronous pure-JS SHA-256 (FIPS 180-4 compliant), returning lowercase 64-char hex.
 */
export function sha256HexSync(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rightRotate(w[i - 15], 7) ^ rightRotate(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rightRotate(w[i - 2], 17) ^ rightRotate(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

/**
 * Computes lowercase SHA-256 hex digest using Web Crypto API (with identical pure-JS fallback).
 */
export async function computeSha256Hex(text: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    try {
      const data = new TextEncoder().encode(text);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
      const bytes = new Uint8Array(digest);
      let hex = '';
      for (let i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
      return hex;
    } catch {
      // Fallback below
    }
  }
  return sha256HexSync(text);
}

/**
 * Deterministic 3D orbital seed in [0, 1) derived from a stable key (e.g. peerId:slug).
 */
export function deterministicOrbitSeed(key: string): number {
  const canonical = key.trim().toLowerCase();
  let h = 2166136261 >>> 0; // FNV-1a 32-bit offset basis
  for (let i = 0; i < canonical.length; i++) {
    h ^= canonical.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Strictly sorts squad members by numeric/lexicographical peerId ASC (tie-broken by slug ASC).
 * Locale-independent so every client produces the exact same canonical order regardless of OS/locale.
 */
export function sortMembersByPeerId(members: SquadMember[]): SquadMember[] {
  return [...members].sort((a, b) => {
    if (a.peerId !== b.peerId) {
      return a.peerId < b.peerId ? -1 : 1;
    }
    if (a.slug !== b.slug) {
      return a.slug < b.slug ? -1 : 1;
    }
    return 0;
  });
}

/**
 * Builds the canonical verifiable draw payload string:
 * Official midnight draw: SUPER_FROZEN_DRAW_V1|${targetDrawAtISO}|${sortedByPeerId.map(m => `${m.peerId}:${m.slug}`).join('|')}
 * Local simulation rehearsal (when simulationSalt provided): appends `|SIM:${simulationSalt}`.
 */
export function buildCanonicalDrawPayload(
  members: SquadMember[],
  targetDrawAtMs: number = DEFAULT_TARGET_DRAW_AT_MS,
  simulationSalt?: string,
): {
  sorted: SquadMember[];
  targetDrawAtISO: string;
  canonicalPayload: string;
} {
  const sorted = sortMembersByPeerId(members);
  const targetDrawAtISO = new Date(targetDrawAtMs).toISOString();
  const rosterPart = sorted.map((m) => `${m.peerId}:${m.slug}`).join('|');
  const saltPart = simulationSalt && simulationSalt.trim().length > 0 ? `|SIM:${simulationSalt.trim()}` : '';
  const canonicalPayload = `SUPER_FROZEN_DRAW_V1|${targetDrawAtISO}|${rosterPart}${saltPart}`;
  return { sorted, targetDrawAtISO, canonicalPayload };
}

/**
 * Deterministic SHA-256 counter-mode uint32 generator seeded from drawHash.
 */
function createDeterministicRng(drawHash: string) {
  let blockIndex = 0;
  let wordIndex = 8;
  let words: number[] = [];

  function nextUint32(): number {
    if (wordIndex >= 8) {
      const hex = sha256HexSync(`${drawHash}|SUPER_FROZEN_CLASH_V1|${blockIndex}`);
      blockIndex += 1;
      words = [];
      for (let i = 0; i < 64; i += 8) {
        words.push(parseInt(hex.slice(i, i + 8), 16) >>> 0);
      }
      wordIndex = 0;
    }
    return words[wordIndex++];
  }

  function nextInt(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let r = nextUint32();
    while (r >= limit) {
      r = nextUint32();
    }
    return r % maxExclusive;
  }

  return { nextUint32, nextInt };
}

/**
 * Builds the deterministic Sticky-Side Left/Right 1v1 Cryo-Clash Gauntlet seeded from drawHash:
 * - Final winner stays 100% uniform 1/N directly from drawHash.
 * - For n >= 4, shuffles the other n - 1 operatives uniformly and places the final winner randomly
 *   into the late dramatic stretch [max(1, n - min(4, ceil(n * 0.25))), n - 1] (1..4 final clashes,
 *   zero early 20-round sweeps!).
 * - Sticky-side arena physics: survivors remain planted on their winning side (left OR right) while
 *   the next operative drops into the opposite vacated side.
 */
export function buildDeterministicBattle(
  sortedMembers: SquadMember[],
  winner: SquadMember,
  drawHash: string,
): { battleLineup: SquadMember[]; battleRounds: BattleRound[] } {
  const n = sortedMembers.length;
  if (n === 0) {
    return { battleLineup: [], battleRounds: [] };
  }
  if (n === 1) {
    return { battleLineup: [sortedMembers[0]], battleRounds: [] };
  }

  const rng = createDeterministicRng(drawHash);
  let lineup: SquadMember[];

  if (n >= 4) {
    const others = sortedMembers.filter((m) => m.id !== winner.id);
    for (let i = others.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      const tmp = others[i];
      others[i] = others[j];
      others[j] = tmp;
    }
    const lateMin = Math.max(1, n - Math.min(4, Math.ceil(n * 0.25)));
    const winnerSlot = lateMin + rng.nextInt(n - lateMin);
    lineup = [...others.slice(0, winnerSlot), winner, ...others.slice(winnerSlot)];
  } else {
    lineup = [...sortedMembers];
    for (let i = n - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      const tmp = lineup[i];
      lineup[i] = lineup[j];
      lineup[j] = tmp;
    }
  }

  const totalRounds = n - 1;
  const battleRounds: BattleRound[] = [];

  let leftFighter = lineup[0];
  let rightFighter = lineup[1];
  let incomingSide: BattleSide = 'right';
  let prevSurvivorId: string | null = null;
  let prevStreak = 0;

  for (let roundIndex = 0; roundIndex < totalRounds; roundIndex++) {
    let survivor: SquadMember;
    let eliminated: SquadMember;

    if (leftFighter.id === winner.id) {
      survivor = leftFighter;
      eliminated = rightFighter;
    } else if (rightFighter.id === winner.id) {
      survivor = rightFighter;
      eliminated = leftFighter;
    } else {
      const rightWins = rng.nextInt(2) === 1;
      survivor = rightWins ? rightFighter : leftFighter;
      eliminated = rightWins ? leftFighter : rightFighter;
    }

    const survivingSide: BattleSide = survivor.id === leftFighter.id ? 'left' : 'right';
    const survivorStreak = survivor.id === prevSurvivorId ? prevStreak + 1 : 1;

    battleRounds.push({
      roundIndex,
      totalRounds,
      leftFighter,
      rightFighter,
      survivor,
      eliminated,
      survivingSide,
      incomingSide,
      survivorStreak,
      remainingAfter: n - (roundIndex + 1),
      isFinal: roundIndex === totalRounds - 1,
    });

    if (roundIndex + 1 < totalRounds) {
      prevSurvivorId = survivor.id;
      prevStreak = survivorStreak;
      const nextChallenger = lineup[roundIndex + 2];
      if (survivingSide === 'left') {
        leftFighter = survivor;
        rightFighter = nextChallenger;
        incomingSide = 'right';
      } else {
        rightFighter = survivor;
        leftFighter = nextChallenger;
        incomingSide = 'left';
      }
    }
  }

  return { battleLineup: lineup, battleRounds };
}

/**
 * Provably fair deterministic winner selection + 1v1 Sticky-Side Cryo-Clash Gauntlet.
 * Pass `simulationSalt` ONLY for Admin "Simulate Final 15s" local previews so each test run picks
 * a fresh random fighter/clash without altering the official Dec 31 00:00:00 MMT result!
 */
export async function computeProvablyFairWinner(
  members: SquadMember[],
  targetDrawAtMs: number = DEFAULT_TARGET_DRAW_AT_MS,
  simulationSalt?: string,
): Promise<DrawResult | null> {
  const { sorted, canonicalPayload } = buildCanonicalDrawPayload(
    members,
    targetDrawAtMs,
    simulationSalt,
  );
  if (sorted.length === 0) return null;

  const drawHash = await computeSha256Hex(canonicalPayload);
  const first64Bits = BigInt(`0x${drawHash.slice(0, 16)}`);
  const winnerIndex = Number(first64Bits % BigInt(sorted.length));
  const winner = sorted[winnerIndex];
  const { battleLineup, battleRounds } = buildDeterministicBattle(sorted, winner, drawHash);

  return {
    winner,
    totalMembers: sorted.length,
    drawHash,
    winnerIndex,
    drawnAtMs: targetDrawAtMs,
    canonicalPayload,
    battleLineup,
    battleRounds,
  };
}
