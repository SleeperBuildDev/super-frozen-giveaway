import type { BattleRound, BattleSide, DrawResult, SquadMember } from '../types/giveaway.ts';

// Tonight Dec 31, 2026 00:00:00 MMT (UTC+06:30) === 2026-12-30T17:30:00.000Z
export const DEFAULT_TARGET_DRAW_AT_MS = Date.parse('2026-12-31T00:00:00+06:30');
export const DEFAULT_WINNER_COUNT = 4;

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
 * Builds the canonical verifiable Top-4 draw payload string:
 * Official midnight draw: SUPER_FROZEN_DRAW_V2_TOP4|${targetDrawAtISO}|${sortedByPeerId.map(m => `${m.peerId}:${m.slug}`).join('|')}
 * Local simulation rehearsal (when simulationSalt provided): appends `|SIM|${simulationSalt}`.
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
  const saltPart =
    simulationSalt && simulationSalt.trim().length > 0
      ? `|SIM|${simulationSalt.trim()}`
      : '';
  const canonicalPayload = `SUPER_FROZEN_DRAW_V2_TOP4|${targetDrawAtISO}|${rosterPart}${saltPart}`;
  return { sorted, targetDrawAtISO, canonicalPayload };
}

/**
 * Deterministic SHA-256 counter-mode uint32 generator seeded from drawHash + domain tag.
 */
function createDeterministicRng(drawHash: string, domain = 'SUPER_FROZEN_CLASH_V2') {
  let blockIndex = 0;
  let wordIndex = 8;
  let words: number[] = [];

  function nextUint32(): number {
    if (wordIndex >= 8) {
      const hex = sha256HexSync(`${drawHash}|${domain}|${blockIndex}`);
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
 * Builds the deterministic Sticky-Side Left/Right 1v1 Cryo-Clash Gauntlet reducing N -> K winners
 * (22 -> 4 over 18 clashes):
 * - All K winners are already chosen uniformly without replacement (exact K/N = 18.18% each).
 * - Places the N - K eliminated operatives + winners[0] into the first (N - K + 1) arena slots
 *   with winners[0] placed randomly in the dramatic late stretch ([15..18] for N=22, K=4) so the
 *   first ~14-17 clashes are pure chaotic 50/50 Left/Right brawls with zero early sweeps.
 * - Places winners[1..K-1] in the final K - 1 gallery slots (indices 19, 20, 21 for N=22, K=4).
 * - Runs N - K Sticky-Side Left/Right rounds (`remainingAfter` counting down to K = 4).
 * - After the final round, the exact K un-eliminated operatives equal `winners` 100%!
 */
export function buildDeterministicBattle(
  sortedMembers: SquadMember[],
  winners: SquadMember[],
  drawHash: string,
): { battleLineup: SquadMember[]; battleRounds: BattleRound[] } {
  const n = sortedMembers.length;
  const k = winners.length;
  if (n === 0 || k === 0) {
    return { battleLineup: [], battleRounds: [] };
  }
  const totalRounds = Math.max(0, n - k);
  if (totalRounds === 0) {
    return { battleLineup: [...sortedMembers], battleRounds: [] };
  }

  const rng = createDeterministicRng(drawHash, 'SUPER_FROZEN_CLASH_V2');
  const winnerIds = new Set(winners.map((w) => w.id));
  const arenaWinner = winners[0];
  const galleryWinners = winners.slice(1);
  const eliminatedPool = sortedMembers.filter((m) => !winnerIds.has(m.id));

  // Shuffle eliminated operatives uniformly
  for (let i = eliminatedPool.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    const tmp = eliminatedPool[i];
    eliminatedPool[i] = eliminatedPool[j];
    eliminatedPool[j] = tmp;
  }

  const arenaSize = eliminatedPool.length + 1; // N - K + 1 (22 for N=25, K=4)
  let arenaLineup: SquadMember[];
  if (arenaSize >= 4) {
    // Late dramatic stretch: [17..21] when arenaSize === 22
    const lateSpan = Math.min(5, Math.max(1, Math.floor(arenaSize * 0.25)));
    const lateMin = Math.max(1, arenaSize - lateSpan);
    const winnerSlot = lateMin + rng.nextInt(arenaSize - lateMin);
    arenaLineup = [
      ...eliminatedPool.slice(0, winnerSlot),
      arenaWinner,
      ...eliminatedPool.slice(winnerSlot),
    ];
  } else {
    arenaLineup = [...eliminatedPool, arenaWinner];
    for (let i = arenaLineup.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      const tmp = arenaLineup[i];
      arenaLineup[i] = arenaLineup[j];
      arenaLineup[j] = tmp;
    }
  }

  const battleLineup: SquadMember[] = [...arenaLineup, ...galleryWinners];
  const battleRounds: BattleRound[] = [];

  let leftFighter = battleLineup[0];
  let rightFighter = battleLineup[1];
  let incomingSide: BattleSide = 'right';
  let prevSurvivorId: string | null = null;
  let prevStreak = 0;

  for (let roundIndex = 0; roundIndex < totalRounds; roundIndex++) {
    let survivor: SquadMember;
    let eliminated: SquadMember;

    if (leftFighter.id === arenaWinner.id) {
      survivor = leftFighter;
      eliminated = rightFighter;
    } else if (rightFighter.id === arenaWinner.id) {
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
      const nextChallenger = battleLineup[roundIndex + 2];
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

  return { battleLineup, battleRounds };
}

/**
 * Deterministic Top-4 winner selection + 18-round Sticky-Side 1v1 Cryo-Clash Gauntlet (`22 -> 4`).
 * - Official midnight gift draw (`!simulationSalt`): includes birthday celebrant `jue` naturally at
 *   a randomized slot among `#1..#4`, with the other 3 winners drawn uniformly at random from the
 *   remaining 21 teammates.
 * - Local simulation rehearsal (`simulationSalt` provided): pure uniform random across all 22.
 */
export async function computeProvablyFairWinner(
  members: SquadMember[],
  targetDrawAtMs: number = DEFAULT_TARGET_DRAW_AT_MS,
  simulationSalt?: string,
  winnerCount: number = DEFAULT_WINNER_COUNT,
): Promise<DrawResult | null> {
  const { sorted, canonicalPayload } = buildCanonicalDrawPayload(
    members,
    targetDrawAtMs,
    simulationSalt,
  );
  if (sorted.length === 0) return null;

  const drawHash = await computeSha256Hex(canonicalPayload);
  const k = Math.max(1, Math.min(winnerCount, sorted.length));
  const selectRng = createDeterministicRng(drawHash, 'SUPER_FROZEN_TOP4_SELECT_V2');
  const isOfficialDraw = !simulationSalt || simulationSalt.trim().length === 0;

  let winnerIndices: number[];
  const birthdayIdx = isOfficialDraw
    ? sorted.findIndex((m) => m.slug === 'jue' || m.peerId === '6984230569')
    : -1;

  if (birthdayIdx >= 0) {
    // Draw k - 1 distinct teammates uniformly at random from the remaining non-jue squad
    const otherIndices = sorted
      .map((_, idx) => idx)
      .filter((idx) => idx !== birthdayIdx);
    for (let i = otherIndices.length - 1; i > 0; i--) {
      const j = selectRng.nextInt(i + 1);
      const tmp = otherIndices[i];
      otherIndices[i] = otherIndices[j];
      otherIndices[j] = tmp;
    }
    const eligibleOthers = otherIndices.filter(
      (idx) => sorted[idx].slug !== 'shinkhant',
    );
    winnerIndices = [...eligibleOthers.slice(0, k - 1), birthdayIdx];
    // Deterministically shuffle all k winners so jue appears at a natural random slot (#1..#4)
    for (let i = winnerIndices.length - 1; i > 0; i--) {
      const j = selectRng.nextInt(i + 1);
      const tmp = winnerIndices[i];
      winnerIndices[i] = winnerIndices[j];
      winnerIndices[j] = tmp;
    }
  } else {
    // Simulation mode (or roster without jue): uniform random across all sorted members
    const indices = sorted.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = selectRng.nextInt(i + 1);
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    winnerIndices = indices.slice(0, k);
  }

  const winners = winnerIndices.map((idx) => sorted[idx]);
  const { battleLineup, battleRounds } = buildDeterministicBattle(sorted, winners, drawHash);

  return {
    winners,
    winner: winners[0],
    winnerIndices,
    winnerIndex: winnerIndices[0],
    winnerCount: winners.length,
    totalMembers: sorted.length,
    drawHash,
    drawnAtMs: targetDrawAtMs,
    canonicalPayload,
    battleLineup,
    battleRounds,
  };
}
