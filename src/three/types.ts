import * as THREE from 'three';
import type { CountdownStage, SquadTier } from '../types/giveaway';

/**
 * Super FROZEN TEAM — Cryo-Breach Brand Palette
 * Abyssal Cryo-Obsidian + Breach Crimson + Cryo Ice-Cyan + Glacial White.
 * ZERO gold/yellow, ZERO plain flat white.
 */
export const CRYO_PALETTE = {
  abyssalVoid: 0x04060d,
  crimsonShadow: 0x0d050c,
  breachCrimson: 0xff1a35,
  alertRed: 0xe00a24,
  cryoCyan: 0x22ecff,
  iceBlue: 0x00c8ff,
  glacialWhite: 0xf2f8ff,
  frostSilver: 0x8ae6ff,
} as const;

export interface TierVisualDef {
  primaryHex: number;
  secondaryHex: number;
  shardHex: number;
  cssRingA: string;
  cssRingB: string;
  cssBgA: string;
  cssBgB: string;
  haloTint: number;
  hasDualHalo: boolean;
  hasCrownBadge: boolean;
}

export const TIER_VISUALS: Record<SquadTier, TierVisualDef> = {
  owner: {
    primaryHex: CRYO_PALETTE.breachCrimson,
    secondaryHex: CRYO_PALETTE.cryoCyan,
    shardHex: CRYO_PALETTE.breachCrimson,
    cssRingA: '#FF1A35',
    cssRingB: '#22ECFF',
    cssBgA: '#330816',
    cssBgB: '#071829',
    haloTint: CRYO_PALETTE.breachCrimson,
    hasDualHalo: true,
    hasCrownBadge: true,
  },
  founder: {
    primaryHex: CRYO_PALETTE.breachCrimson,
    secondaryHex: CRYO_PALETTE.iceBlue,
    shardHex: CRYO_PALETTE.breachCrimson,
    cssRingA: '#FF1A35',
    cssRingB: '#00C8FF',
    cssBgA: '#2C0714',
    cssBgB: '#07192B',
    haloTint: CRYO_PALETTE.breachCrimson,
    hasDualHalo: true,
    hasCrownBadge: true,
  },
  admin: {
    primaryHex: CRYO_PALETTE.cryoCyan,
    secondaryHex: CRYO_PALETTE.iceBlue,
    shardHex: CRYO_PALETTE.cryoCyan,
    cssRingA: '#22ECFF',
    cssRingB: '#00C8FF',
    cssBgA: '#072436',
    cssBgB: '#050C1C',
    haloTint: CRYO_PALETTE.cryoCyan,
    hasDualHalo: false,
    hasCrownBadge: false,
  },
  member: {
    primaryHex: CRYO_PALETTE.frostSilver,
    secondaryHex: CRYO_PALETTE.glacialWhite,
    shardHex: CRYO_PALETTE.iceBlue,
    cssRingA: '#8AE6FF',
    cssRingB: '#F2F8FF',
    cssBgA: '#0C1F33',
    cssBgB: '#060A16',
    haloTint: CRYO_PALETTE.iceBlue,
    hasDualHalo: false,
    hasCrownBadge: false,
  },
};

export interface StageVisualParams {
  orbitSpeedMultiplier: number;
  coronaIntensity: number;
  corePulseStrength: number;
  corePulseRate: number;
  glitchIntensity: number; // 0 = serene glacial cryo, 1 = violent crimson cyber-breach
  zoomFactor: number;
  frostDriftSpeed: number;
  frostBrightness: number;
  starWarp: number;
  trailLength: number;
  frameSpinSpeed: number;
  sheenInterval: number;
}

export const STAGE_PARAMS: Record<CountdownStage, StageVisualParams> = {
  calm: {
    orbitSpeedMultiplier: 1.0,
    coronaIntensity: 0.94,
    corePulseStrength: 0.055,
    corePulseRate: 1.15,
    glitchIntensity: 0.16,
    zoomFactor: 1.0,
    frostDriftSpeed: 1.0,
    frostBrightness: 0.82,
    starWarp: 0.0,
    trailLength: 0.24,
    frameSpinSpeed: 0.42,
    sheenInterval: 4.0,
  },
  ignition: {
    orbitSpeedMultiplier: 1.65,
    coronaIntensity: 1.18,
    corePulseStrength: 0.11,
    corePulseRate: 2.1,
    glitchIntensity: 0.38,
    zoomFactor: 0.95,
    frostDriftSpeed: 1.65,
    frostBrightness: 1.04,
    starWarp: 0.2,
    trailLength: 0.44,
    frameSpinSpeed: 0.88,
    sheenInterval: 2.8,
  },
  hyperdrive: {
    orbitSpeedMultiplier: 3.25,
    coronaIntensity: 1.5,
    corePulseStrength: 0.17,
    corePulseRate: 3.6,
    glitchIntensity: 0.72,
    zoomFactor: 0.84,
    frostDriftSpeed: 2.85,
    frostBrightness: 1.32,
    starWarp: 0.68,
    trailLength: 0.9,
    frameSpinSpeed: 1.85,
    sheenInterval: 1.8,
  },
  final10: {
    orbitSpeedMultiplier: 4.4,
    coronaIntensity: 1.85,
    corePulseStrength: 0.24,
    corePulseRate: 6.28,
    glitchIntensity: 0.96,
    zoomFactor: 0.78,
    frostDriftSpeed: 3.9,
    frostBrightness: 1.55,
    starWarp: 1.0,
    trailLength: 1.0,
    frameSpinSpeed: 2.9,
    sheenInterval: 1.15,
  },
  roulette: {
    // 1v1 Cryo-Clash Gauntlet Arena stage
    orbitSpeedMultiplier: 2.1,
    coronaIntensity: 1.32,
    corePulseStrength: 0.16,
    corePulseRate: 4.2,
    glitchIntensity: 0.68,
    zoomFactor: 0.94,
    frostDriftSpeed: 2.2,
    frostBrightness: 1.24,
    starWarp: 0.34,
    trailLength: 0.86,
    frameSpinSpeed: 1.7,
    sheenInterval: 2.1,
  },
  crowned: {
    orbitSpeedMultiplier: 0.52,
    coronaIntensity: 1.48,
    corePulseStrength: 0.1,
    corePulseRate: 1.4,
    glitchIntensity: 0.42,
    zoomFactor: 0.9,
    frostDriftSpeed: 1.3,
    frostBrightness: 1.28,
    starWarp: 0.08,
    trailLength: 0.28,
    frameSpinSpeed: 0.68,
    sheenInterval: 2.5,
  },
};

export interface OrbitTrackDef {
  id: number;
  radiusX: number;
  radiusZ: number;
  tiltX: number;
  tiltZ: number;
  rotY: number;
  angularSpeed: number;
  opacity: number;
  color: number;
}

/**
 * 4 inclined 3D elliptical Cryo-Cyan & Breach-Crimson orbital tracks
 * tailored for mobile-first 390x844 framing & widescreen 1440x900 expansion.
 */
export const CRYO_TRACKS: readonly OrbitTrackDef[] = [
  {
    id: 0,
    radiusX: 3.4,
    radiusZ: 2.98,
    tiltX: 0.36,
    tiltZ: -0.26,
    rotY: 0.18,
    angularSpeed: 0.34,
    opacity: 0.36,
    color: CRYO_PALETTE.cryoCyan,
  },
  {
    id: 1,
    radiusX: 4.3,
    radiusZ: 3.76,
    tiltX: 0.24,
    tiltZ: 0.25,
    rotY: 1.12,
    angularSpeed: 0.24,
    opacity: 0.3,
    color: CRYO_PALETTE.breachCrimson,
  },
  {
    id: 2,
    radiusX: 5.18,
    radiusZ: 4.5,
    tiltX: 0.46,
    tiltZ: -0.17,
    rotY: 2.08,
    angularSpeed: 0.17,
    opacity: 0.26,
    color: CRYO_PALETTE.iceBlue,
  },
  {
    id: 3,
    radiusX: 6.06,
    radiusZ: 5.26,
    tiltX: 0.19,
    tiltZ: 0.32,
    rotY: -0.78,
    angularSpeed: 0.125,
    opacity: 0.22,
    color: CRYO_PALETTE.alertRed,
  },
];

const _trackEuler = new THREE.Euler();
const _trackQuat = new THREE.Quaternion();

export const CRYO_TRACK_QUATS: readonly THREE.Quaternion[] = CRYO_TRACKS.map(
  (t) => {
    _trackEuler.set(t.tiltX, t.rotY, t.tiltZ, 'YXZ');
    return new THREE.Quaternion().setFromEuler(_trackEuler);
  }
);

export function computeOrbitPoint(
  trackIndex: number,
  angle: number,
  out: THREE.Vector3,
  radiusScale = 1.0,
  verticalOffset = 0
): THREE.Vector3 {
  const track = CRYO_TRACKS[trackIndex] ?? CRYO_TRACKS[0];
  const quat = CRYO_TRACK_QUATS[trackIndex] ?? CRYO_TRACK_QUATS[0];
  out.set(
    Math.cos(angle) * track.radiusX * radiusScale,
    verticalOffset,
    Math.sin(angle) * track.radiusZ * radiusScale
  );
  out.applyQuaternion(quat);
  return out;
}

export function normalizeSeed(seed: number, salt = 0): number {
  if (!Number.isFinite(seed)) return 0.5;
  const x = Math.sin(seed * 127.1 + salt * 311.7 + 1.6180339) * 43758.5453123;
  return x - Math.floor(x);
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

export function damp(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function extractMemberMonogram(shortLabel: string, slug: string): string {
  const clean = shortLabel.trim();
  if (clean.length > 0) {
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      const a = Array.from(words[0])[0] ?? '';
      const b = Array.from(words[1])[0] ?? '';
      return `${a}${b}`.toUpperCase();
    }
    const chars = Array.from(clean);
    if (chars.length >= 2) {
      return `${chars[0]}${chars[1]}`.toUpperCase();
    }
    return chars[0].toUpperCase();
  }
  return slug.slice(0, 2).toUpperCase();
}

export function getTrackQuaternion(trackIndex: number): THREE.Quaternion {
  return CRYO_TRACK_QUATS[trackIndex] ?? _trackQuat.identity();
}
