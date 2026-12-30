import * as THREE from 'three';
import type {
  BattlePhase,
  BattleRound,
  CountdownStage,
  SquadMember,
  SquadTier,
} from '../types/giveaway';
import type {
  AvatarVariant,
  CryoSpriteAssets3D,
  LabelVariant,
} from './CryoSpriteAssets3D';
import {
  CRYO_PALETTE,
  CRYO_TRACKS,
  CRYO_TRACK_QUATS,
  TIER_VISUALS,
  computeOrbitPoint,
  damp,
  hashString,
  normalizeSeed,
  type StageVisualParams,
} from './types';

const TRACK_VERTEX = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;
  void main() {
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRACK_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uBaseOpacity;
  uniform float uBoost;
  uniform vec3 uColor;
  varying float vProgress;

  void main() {
    float p1 = fract(vProgress - uTime * 0.14);
    float p2 = fract(vProgress - uTime * 0.14 + 0.5);
    float pulse1 = exp(-pow(min(p1, 1.0 - p1) * 14.0, 2.0));
    float pulse2 = exp(-pow(min(p2, 1.0 - p2) * 18.0, 2.0)) * 0.65;

    float shimmer = 0.72 + 0.28 * sin(vProgress * 37.699 + uTime * 1.4);
    float alpha = (uBaseOpacity * shimmer + (pulse1 + pulse2) * 0.62) * uBoost;
    vec3 col = mix(uColor, vec3(0.95, 0.99, 1.0), clamp(pulse1 * 0.85, 0.0, 1.0));

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

const ORB_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ORB_FRAGMENT = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform float uGlowBoost;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 1.5);
    vec3 col = mix(uSecondaryColor * 0.35, uPrimaryColor, fresnel);
    col += vec3(0.95, 0.99, 1.0) * fresnel * 0.55;
    col *= uGlowBoost;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const RETICLE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Sharp Cryo-Cyan & Breach-Crimson Tactical Lock-On Reticle for focusMemberId!
 */
const RETICLE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.005) discard;
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Outer segmented cryo-cyan brackets rotating clockwise
    float outerRing = exp(-pow((r - 0.80) * 24.0, 2.0));
    float segments = smoothstep(0.14, 0.34, sin((angle + uTime * 1.55) * 4.0));

    // Inner counter-rotating breach-crimson precision ticks
    float innerRing = exp(-pow((r - 0.58) * 28.0, 2.0));
    float ticks = 0.38 + 0.62 * smoothstep(0.2, 0.6, sin((angle - uTime * 2.2) * 12.0));

    // 4 sharp crimson tactical lock-on ticks
    float crossX = exp(-pow(abs(p.y) * 30.0, 2.0)) * smoothstep(0.56, 0.68, abs(p.x)) * (1.0 - smoothstep(0.86, 0.96, abs(p.x)));
    float crossY = exp(-pow(abs(p.x) * 30.0, 2.0)) * smoothstep(0.56, 0.68, abs(p.y)) * (1.0 - smoothstep(0.86, 0.96, abs(p.y)));

    float pulse = 0.82 + 0.18 * sin(uTime * 7.5);
    float cyanEnergy = (outerRing * segments * 1.2) * pulse * uOpacity;
    float crimsonEnergy = (innerRing * ticks * 0.88 + (crossX + crossY) * 1.25) * pulse * uOpacity;
    float total = cyanEnergy + crimsonEnergy;
    if (total < 0.005) discard;

    vec3 col = vec3(0.133, 0.925, 1.0) * cyanEnergy + vec3(1.0, 0.102, 0.208) * crimsonEnergy;
    col += vec3(0.95, 0.99, 1.0) * min(cyanEnergy, crimsonEnergy) * 0.65;

    gl_FragColor = vec4(col, clamp(total, 0.0, 1.0));
  }
`;

export interface CryoBattleCallbacks {
  onRoundChange?: (round: BattleRound | null, phase: BattlePhase) => void;
  onImpact?: (
    impactWorldPos: THREE.Vector3,
    tierColorHex: number,
    isFinal: boolean
  ) => void;
  onEnterFinal?: () => void;
  onBattleComplete?: () => void;
}

const TRAIL_SEGMENTS = 9;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

interface SquadBallNode {
  id: string;
  member: SquadMember;
  trackIndex: number;
  baseAngle: number;
  currentAngle: number;
  radiusJitter: number;
  verticalOffset: number;
  baseRadius: number;

  group: THREE.Group;
  orbMesh: THREE.Mesh;
  photoSprite: THREE.Sprite;
  avatarVariant: AvatarVariant;
  haloSprite: THREE.Sprite;
  secondaryHaloSprite: THREE.Sprite | null; // Dual Crimson+Cyan halo for Owner/Founders!
  labelSprite: THREE.Sprite;
  labelVariant: LabelVariant;
  labelAspect: number;

  trailLine: THREE.Line;
  trailGeo: THREE.BufferGeometry;
  trailMat: THREE.LineBasicMaterial;
  trailPositions: Float32Array;

  worldPos: THREE.Vector3;
  battlePos: THREE.Vector3;
  battlePosInitialized: boolean;
  hoverScale: number;
  celebrationRadius: number;
  celebrationAngle: number;
  lastDepthOrder: number;
}

type InternalBattleStage =
  | 'inactive'
  | 'align'
  | 'duel'
  | 'launch'
  | 'aftermath'
  | 'done';

interface RoundTiming {
  duelDur: number;
  launchDur: number;
  aftermathDur: number;
}

/**
 * Super FROZEN TEAM — 25 Real Telegram Profile-Photo 3D Fighter Balls +
 * Sticky-Side Left/Right Midnight 1v1 Cryo-Clash Gauntlet Arena!
 */
export class SquadPlanets3D {
  public readonly group = new THREE.Group();

  private readonly assets: CryoSpriteAssets3D;
  private readonly callbacks: CryoBattleCallbacks;
  private isCompactMobile: boolean;
  private isPortrait = true;

  private readonly trackLines: THREE.LineLoop[] = [];
  private readonly trackMats: THREE.ShaderMaterial[] = [];

  private readonly sharedSphereGeo: THREE.SphereGeometry;
  private readonly tierOrbMats: Record<SquadTier, THREE.ShaderMaterial>;
  private readonly winnerOrbMat: THREE.ShaderMaterial;

  private readonly nodes = new Map<string, SquadBallNode>();
  private orderedNodes: SquadBallNode[] = [];

  // 4-Winner Radiant Cryo-Crimson Coronation Rings & Beacons (supports 1..4 simultaneous champions!)
  private readonly winnerRingGeoCyan: THREE.TorusGeometry;
  private readonly winnerRingGeoCrimson: THREE.TorusGeometry;
  private readonly winnerMarkers: Array<{
    group: THREE.Group;
    ringCyan: THREE.Mesh;
    ringCrimson: THREE.Mesh;
    beacon: THREE.Sprite;
  }> = [];

  // Crimson/Cyan Tactical Lock-On Reticle (focusMemberId)
  private readonly reticleMesh: THREE.Mesh;
  private readonly reticleMat: THREE.ShaderMaterial;
  private reticleTargetId: string | null = null;
  private reticleRemaining = 0;

  // Synchronized giveaway state
  private winnerIds: string[] = [];
  private readonly winnerIdSet = new Set<string>();
  private readonly winnerOrderMap = new Map<string, number>();
  private hoveredId: string | null = null;
  private stage: CountdownStage = 'calm';

  // Smooth choreography blends
  private simTime = 0;
  private orbitSpeedCurrent = 1.0;
  private trailLengthCurrent = 0.24;
  private battleBlend = 0;
  private crownedBlend = 0;

  // Sticky-Side 1v1 Cryo-Clash Gauntlet State Machine
  private battleLineup: SquadMember[] = [];
  private battleRounds: BattleRound[] = [];
  private battleSessionKey = '';
  private battleStage: InternalBattleStage = 'inactive';
  private battlePhaseElapsed = 0;
  private battleRoundIndex = 0;
  private battleTiming: RoundTiming = {
    duelDur: 0.5,
    launchDur: 0.16,
    aftermathDur: 0.34,
  };
  private readonly eliminatedSet = new Set<string>();
  private readonly winStreaks = new Map<string, number>();
  private finalSignalSent = false;
  private battleCompleteSent = false;

  // Scratch vectors (zero per-frame allocations)
  private readonly tmpOrbitPos = new THREE.Vector3();
  private readonly tmpTargetPos = new THREE.Vector3();
  private readonly tmpCrownedPos = new THREE.Vector3();
  private readonly tmpTrailPos = new THREE.Vector3();
  private readonly tmpImpactPos = new THREE.Vector3();
  private readonly tmpLeftPad = new THREE.Vector3();
  private readonly tmpRightPad = new THREE.Vector3();
  private readonly tmpCamDir = new THREE.Vector3();
  private readonly tmpCamRight = new THREE.Vector3();
  private readonly tmpCamUp = new THREE.Vector3();
  private readonly tmpNdc = new THREE.Vector3();
  private readonly tmpViewPos = new THREE.Vector3();
  private readonly tmpSunViewPos = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();

  constructor(
    assets: CryoSpriteAssets3D,
    isCompactMobile: boolean,
    callbacks: CryoBattleCallbacks = {}
  ) {
    this.assets = assets;
    this.isCompactMobile = isCompactMobile;
    this.callbacks = callbacks;
    this.group.name = 'SquadPlanets3D';

    // 1. Build 4 Inclined Elliptical Cryo-Cyan & Breach-Crimson Orbital Tracks
    const trackSegments = 104;
    for (let i = 0; i < CRYO_TRACKS.length; i++) {
      const def = CRYO_TRACKS[i];
      const positions = new Float32Array(trackSegments * 3);
      const progress = new Float32Array(trackSegments);
      const v = new THREE.Vector3();

      for (let s = 0; s < trackSegments; s++) {
        const frac = s / trackSegments;
        const angle = frac * Math.PI * 2;
        computeOrbitPoint(i, angle, v);
        positions[s * 3] = v.x;
        positions[s * 3 + 1] = v.y;
        positions[s * 3 + 2] = v.z;
        progress[s] = frac;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: TRACK_VERTEX,
        fragmentShader: TRACK_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uBaseOpacity: { value: def.opacity },
          uBoost: { value: 1.0 },
          uColor: { value: new THREE.Color(def.color) },
        },
      });

      const lineLoop = new THREE.LineLoop(geo, mat);
      lineLoop.renderOrder = 1;
      this.group.add(lineLoop);
      this.trackLines.push(lineLoop);
      this.trackMats.push(mat);
    }

    // 2. Shared Sphere Geometry & Tier Rim-Lit Orb Materials
    this.sharedSphereGeo = new THREE.SphereGeometry(1, 20, 14);
    const makeOrbMat = (
      primary: number,
      secondary: number,
      boost = 1.1
    ) =>
      new THREE.ShaderMaterial({
        vertexShader: ORB_VERTEX,
        fragmentShader: ORB_FRAGMENT,
        uniforms: {
          uPrimaryColor: { value: new THREE.Color(primary) },
          uSecondaryColor: { value: new THREE.Color(secondary) },
          uGlowBoost: { value: boost },
        },
      });

    this.tierOrbMats = {
      owner: makeOrbMat(
        CRYO_PALETTE.breachCrimson,
        CRYO_PALETTE.cryoCyan,
        1.28
      ),
      founder: makeOrbMat(
        CRYO_PALETTE.breachCrimson,
        CRYO_PALETTE.iceBlue,
        1.22
      ),
      admin: makeOrbMat(CRYO_PALETTE.cryoCyan, CRYO_PALETTE.iceBlue, 1.14),
      member: makeOrbMat(
        CRYO_PALETTE.frostSilver,
        CRYO_PALETTE.glacialWhite,
        1.08
      ),
    };
    this.winnerOrbMat = makeOrbMat(
      CRYO_PALETTE.cryoCyan,
      CRYO_PALETTE.breachCrimson,
      1.42
    );

    // 3. 4-Winner Coronation Radiant Dual Cyan + Crimson Rings & Star Beacons
    this.winnerRingGeoCyan = new THREE.TorusGeometry(0.76, 0.032, 12, 48);
    this.winnerRingGeoCrimson = new THREE.TorusGeometry(1.02, 0.02, 12, 48);
    for (let w = 0; w < 4; w++) {
      const mGroup = new THREE.Group();
      const winMatCyan = new THREE.MeshBasicMaterial({
        color: CRYO_PALETTE.cryoCyan,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const winMatCrimson = new THREE.MeshBasicMaterial({
        color: CRYO_PALETTE.breachCrimson,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringCyan = new THREE.Mesh(this.winnerRingGeoCyan, winMatCyan);
      const ringCrimson = new THREE.Mesh(
        this.winnerRingGeoCrimson,
        winMatCrimson
      );
      ringCyan.rotation.set(Math.PI * 0.32, w * 0.45, 0);
      ringCrimson.rotation.set(-Math.PI * 0.42, 0.55 + w * 0.35, 0.22);

      const winBeaconMat = new THREE.SpriteMaterial({
        map: assets.flareTexture,
        color: 0xf2f8ff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beacon = new THREE.Sprite(winBeaconMat);
      beacon.scale.set(2.75, 2.75, 1);
      beacon.renderOrder = 14;

      mGroup.add(ringCyan, ringCrimson, beacon);
      mGroup.visible = false;
      this.group.add(mGroup);
      this.winnerMarkers.push({
        group: mGroup,
        ringCyan,
        ringCrimson,
        beacon,
      });
    }

    // 4. Crimson/Cyan Tactical Lock-On Reticle (focusMemberId)
    const reticleGeo = new THREE.PlaneGeometry(1.95, 1.95, 1, 1);
    this.reticleMat = new THREE.ShaderMaterial({
      vertexShader: RETICLE_VERTEX,
      fragmentShader: RETICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
    });
    this.reticleMesh = new THREE.Mesh(reticleGeo, this.reticleMat);
    this.reticleMesh.visible = false;
    this.reticleMesh.renderOrder = 17;
    this.group.add(this.reticleMesh);
  }

  public setViewportMode(isPortrait: boolean, isCompactMobile: boolean): void {
    this.isPortrait = isPortrait;
    this.isCompactMobile = isCompactMobile;
  }

  /**
   * Synchronize all 25 pre-loaded Super FROZEN TEAM members into 3D real-avatar fighter balls.
   */
  public syncMembers(
    members: SquadMember[],
    winnerIds: string[]
  ): void {
    this.winnerIds = winnerIds;
    this.winnerIdSet.clear();
    this.winnerOrderMap.clear();
    for (let i = 0; i < winnerIds.length; i++) {
      this.winnerIdSet.add(winnerIds[i]);
      this.winnerOrderMap.set(winnerIds[i], i);
    }

    const incomingIds = new Set<string>();
    const perTrackCounts = [0, 0, 0, 0];
    const total = members.length;

    for (let idx = 0; idx < total; idx++) {
      const member = members[idx];
      const id = member.id;
      incomingIds.add(id);

      const trackIndex = idx % CRYO_TRACKS.length;
      const trackSlot = perTrackCounts[trackIndex]++;
      const seed = Number.isFinite(member.orbitSeed)
        ? member.orbitSeed
        : hashString(id);

      const jitterA = (normalizeSeed(seed, 1) - 0.5) * 0.22;
      const baseAngle =
        (trackSlot * GOLDEN_ANGLE + trackIndex * 1.15 + jitterA) %
        (Math.PI * 2);
      const radiusJitter = 0.94 + normalizeSeed(seed, 2) * 0.12;
      const verticalOffset = (normalizeSeed(seed, 3) - 0.5) * 0.26;
      const isLeader = member.tier === 'owner' || member.tier === 'founder';
      const baseRadius =
        (isLeader ? 0.275 : member.tier === 'admin' ? 0.245 : 0.23) +
        normalizeSeed(seed, 5) * 0.03;

      const labelVariant = this.resolveLabelVariant(member);
      const avatarVariant = this.resolveAvatarVariant(member);

      let node = this.nodes.get(id);
      if (!node) {
        node = this.createMemberNode(
          member,
          trackIndex,
          baseAngle,
          radiusJitter,
          verticalOffset,
          baseRadius,
          labelVariant,
          avatarVariant
        );
        this.nodes.set(id, node);
      } else {
        node.member = member;
        this.applyNodeVisualVariant(node, labelVariant, avatarVariant);
      }

      node.celebrationAngle = (idx / Math.max(1, total)) * Math.PI * 2;
      node.celebrationRadius = 5.3 + (idx % 3) * 0.48;
    }

    for (const [id, node] of this.nodes.entries()) {
      if (!incomingIds.has(id)) {
        this.destroyMemberNode(node);
        this.nodes.delete(id);
      }
    }

    this.orderedNodes = Array.from(this.nodes.values());
  }

  public syncBattleState(
    stage: CountdownStage,
    battleLineup?: SquadMember[],
    battleRounds?: BattleRound[]
  ): void {
    const prevIsBattle = this.stage === 'roulette';
    const nextIsBattle = stage === 'roulette';
    const crownedChanged = (stage === 'crowned') !== (this.stage === 'crowned');

    this.stage = stage;

    const lineup = battleLineup ?? [];
    const rounds = battleRounds ?? [];
    const nextKey =
      lineup.map((m) => m.id).join(',') +
      '|' +
      rounds.map((r) => `${r.leftFighter.id}-${r.rightFighter.id}-${r.survivingSide}`).join(';');

    if (nextIsBattle) {
      if (
        !prevIsBattle ||
        this.battleStage === 'inactive' ||
        (nextKey !== this.battleSessionKey && lineup.length > 0)
      ) {
        this.startBattleGauntlet(lineup, rounds, nextKey);
      }
    } else if (prevIsBattle && !nextIsBattle) {
      if (stage !== 'crowned') {
        this.resetBattleState();
      } else {
        this.battleStage = 'done';
      }
    }

    if (crownedChanged || !nextIsBattle) {
      this.refreshAllVariants();
    }
  }

  private startBattleGauntlet(
    lineup: SquadMember[],
    rounds: BattleRound[],
    sessionKey: string
  ): void {
    this.battleLineup = lineup;
    this.battleRounds = rounds;
    this.battleSessionKey = sessionKey;
    this.eliminatedSet.clear();
    this.winStreaks.clear();
    this.battleRoundIndex = 0;
    this.battlePhaseElapsed = 0;
    this.finalSignalSent = false;
    this.battleCompleteSent = false;

    for (const node of this.orderedNodes) {
      node.battlePos.copy(node.worldPos);
      node.battlePosInitialized = true;
      node.group.visible = true;
    }

    this.battleStage = 'align';
    this.callbacks.onRoundChange?.(null, 'align');
    this.refreshAllVariants();
  }

  private resetBattleState(): void {
    this.battleStage = 'inactive';
    this.battlePhaseElapsed = 0;
    this.battleRoundIndex = 0;
    this.battleSessionKey = '';
    this.eliminatedSet.clear();
    this.winStreaks.clear();
    this.finalSignalSent = false;
    this.battleCompleteSent = false;
    for (const node of this.orderedNodes) {
      node.battlePosInitialized = false;
      node.group.visible = true;
    }
  }

  private computeRoundTiming(
    round: BattleRound,
    reducedMotion: boolean
  ): RoundTiming {
    if (reducedMotion) {
      return round.isFinal
        ? { duelDur: 0.65, launchDur: 0.16, aftermathDur: 0.55 }
        : { duelDur: 0.14, launchDur: 0.08, aftermathDur: 0.1 };
    }

    // Use roundsLeft (1 = Final Cut 5->4, 2 = 6->5, 3 = 7->6, 4 = 8->7, 5 = 9->8)
    // so progressive slow-down works seamlessly for Top-4 (21 rounds) OR 1-winner draws!
    const roundsLeft = Math.max(1, round.totalRounds - round.roundIndex);
    if (round.isFinal || roundsLeft === 1) {
      // Slow-motion FINAL CUT (5 -> 4 WINNERS!) (~2.6s)
      return { duelDur: 1.24, launchDur: 0.24, aftermathDur: 1.12 };
    }
    if (roundsLeft === 2) {
      return { duelDur: 0.82, launchDur: 0.19, aftermathDur: 0.54 };
    }
    if (roundsLeft === 3) {
      return { duelDur: 0.64, launchDur: 0.17, aftermathDur: 0.42 };
    }
    if (roundsLeft === 4) {
      return { duelDur: 0.5, launchDur: 0.15, aftermathDur: 0.35 };
    }
    if (roundsLeft === 5) {
      return { duelDur: 0.4, launchDur: 0.14, aftermathDur: 0.28 };
    }

    const earlyCount = Math.max(1, round.totalRounds - 5);
    const perEarly = THREE.MathUtils.clamp(8.0 / earlyCount, 0.18, 0.52);
    return {
      duelDur: perEarly * 0.47,
      launchDur: perEarly * 0.24,
      aftermathDur: perEarly * 0.29,
    };
  }

  private isActiveDuelist(memberId: string): boolean {
    if (
      this.battleStage !== 'duel' &&
      this.battleStage !== 'launch' &&
      this.battleStage !== 'aftermath'
    ) {
      return false;
    }
    const round = this.battleRounds[this.battleRoundIndex];
    if (!round) return false;
    return (
      round.leftFighter.id === memberId || round.rightFighter.id === memberId
    );
  }

  private resolveAvatarVariant(member: SquadMember): AvatarVariant {
    if (this.stage === 'crowned' && this.winnerIdSet.has(member.id)) {
      return 'winner';
    }
    return 'normal';
  }

  private resolveLabelVariant(member: SquadMember): LabelVariant {
    if (this.stage === 'crowned' && this.winnerIdSet.has(member.id)) {
      return 'winner';
    }
    if (this.isActiveDuelist(member.id)) {
      return 'duelist';
    }
    if (member.tier === 'owner' || member.tier === 'founder') {
      return 'founder';
    }
    return 'normal';
  }

  private applyNodeVisualVariant(
    node: SquadBallNode,
    labelVariant: LabelVariant,
    avatarVariant: AvatarVariant
  ): void {
    if (node.labelVariant !== labelVariant) {
      const texEntry = this.assets.getLabelTexture(
        node.member.shortLabel,
        labelVariant,
        node.member.tier
      );
      const lMat = node.labelSprite.material as THREE.SpriteMaterial;
      lMat.map = texEntry.texture;
      lMat.needsUpdate = true;
      node.labelVariant = labelVariant;
      node.labelAspect = texEntry.aspect;
    }

    if (node.avatarVariant !== avatarVariant) {
      const avTex = this.assets.getMemberPhotoBallTexture(
        node.member,
        avatarVariant
      );
      const aMat = node.photoSprite.material as THREE.SpriteMaterial;
      aMat.map = avTex;
      aMat.needsUpdate = true;
      node.avatarVariant = avatarVariant;
    }

    node.orbMesh.material =
      avatarVariant === 'winner'
        ? this.winnerOrbMat
        : this.tierOrbMats[node.member.tier];
  }

  private refreshAllVariants(): void {
    for (const node of this.orderedNodes) {
      this.applyNodeVisualVariant(
        node,
        this.resolveLabelVariant(node.member),
        this.resolveAvatarVariant(node.member)
      );
    }
  }

  private createMemberNode(
    member: SquadMember,
    trackIndex: number,
    baseAngle: number,
    radiusJitter: number,
    verticalOffset: number,
    baseRadius: number,
    labelVariant: LabelVariant,
    avatarVariant: AvatarVariant
  ): SquadBallNode {
    const group = new THREE.Group();
    const tierDef = TIER_VISUALS[member.tier];

    // 1. 3D Rim-Lit Fighter Sphere Silhouette
    const orbMesh = new THREE.Mesh(
      this.sharedSphereGeo,
      avatarVariant === 'winner'
        ? this.winnerOrbMat
        : this.tierOrbMats[member.tier]
    );
    orbMesh.scale.setScalar(baseRadius);
    orbMesh.renderOrder = 12;
    group.add(orbMesh);

    // 2. REAL Circular Telegram Profile Photo 3D Glass-Bezel Medallion!
    const photoTex = this.assets.getMemberPhotoBallTexture(
      member,
      avatarVariant
    );
    const photoMat = new THREE.SpriteMaterial({
      map: photoTex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      depthTest: false,
    });
    const photoSprite = new THREE.Sprite(photoMat);
    const photoScale = baseRadius * 2.46;
    photoSprite.scale.set(photoScale, photoScale, 1);
    photoSprite.renderOrder = 13;
    group.add(photoSprite);

    // 3. Tier-Coded Cryo/Crimson Plasma Halo (+ Dual Halo for Owner/Founders!)
    const haloMat = new THREE.SpriteMaterial({
      map: tierDef.hasDualHalo
        ? this.assets.crimsonHaloTexture
        : this.assets.cyanHaloTexture,
      color: tierDef.haloTint,
      transparent: true,
      opacity: tierDef.hasDualHalo ? 0.92 : member.tier === 'admin' ? 0.8 : 0.66,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    const haloSize = baseRadius * (tierDef.hasDualHalo ? 5.2 : 4.3);
    haloSprite.scale.set(haloSize, haloSize, 1);
    haloSprite.renderOrder = 11;
    group.add(haloSprite);

    let secondaryHaloSprite: THREE.Sprite | null = null;
    if (tierDef.hasDualHalo) {
      const cyanMat = new THREE.SpriteMaterial({
        map: this.assets.cyanHaloTexture,
        color: CRYO_PALETTE.cryoCyan,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      secondaryHaloSprite = new THREE.Sprite(cyanMat);
      secondaryHaloSprite.scale.set(baseRadius * 6.0, baseRadius * 6.0, 1);
      secondaryHaloSprite.renderOrder = 10;
      group.add(secondaryHaloSprite);
    }

    // 4. Crisp Bilingual Name Pill (member.shortLabel)
    const texEntry = this.assets.getLabelTexture(
      member.shortLabel,
      labelVariant,
      member.tier
    );
    const labelMat = new THREE.SpriteMaterial({
      map: texEntry.texture,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      depthTest: false,
    });
    const labelSprite = new THREE.Sprite(labelMat);
    labelSprite.position.set(0, baseRadius + 0.42, 0);
    labelSprite.renderOrder = 15;
    group.add(labelSprite);

    // 5. Tapered Cryo-Cyan / Breach-Crimson Speed Trail
    const trailPositions = new Float32Array(TRAIL_SEGMENTS * 3);
    const trailColors = new Float32Array(TRAIL_SEGMENTS * 3);
    const trailCol = new THREE.Color(tierDef.primaryHex);
    const tailAccent = new THREE.Color(tierDef.secondaryHex);
    for (let s = 0; s < TRAIL_SEGMENTS; s++) {
      const f = 1 - s / (TRAIL_SEGMENTS - 1);
      trailColors[s * 3] = THREE.MathUtils.lerp(tailAccent.r, trailCol.r, f);
      trailColors[s * 3 + 1] = THREE.MathUtils.lerp(
        tailAccent.g,
        trailCol.g,
        f
      );
      trailColors[s * 3 + 2] = THREE.MathUtils.lerp(
        tailAccent.b,
        trailCol.b,
        f
      );
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(trailPositions, 3)
    );
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
    const trailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    trailLine.frustumCulled = false;
    trailLine.renderOrder = 11;

    const worldPos = new THREE.Vector3();
    computeOrbitPoint(
      trackIndex,
      baseAngle,
      worldPos,
      radiusJitter,
      verticalOffset
    );
    group.position.copy(worldPos);

    this.group.add(group);
    this.group.add(trailLine);

    return {
      id: member.id,
      member,
      trackIndex,
      baseAngle,
      currentAngle: baseAngle,
      radiusJitter,
      verticalOffset,
      baseRadius,
      group,
      orbMesh,
      photoSprite,
      avatarVariant,
      haloSprite,
      secondaryHaloSprite,
      labelSprite,
      labelVariant,
      labelAspect: texEntry.aspect,
      trailLine,
      trailGeo,
      trailMat,
      trailPositions,
      worldPos,
      battlePos: worldPos.clone(),
      battlePosInitialized: false,
      hoverScale: 1.0,
      celebrationRadius: 5.4,
      celebrationAngle: 0,
      lastDepthOrder: 0,
    };
  }

  private destroyMemberNode(node: SquadBallNode): void {
    this.group.remove(node.group);
    this.group.remove(node.trailLine);
    (node.photoSprite.material as THREE.SpriteMaterial).dispose();
    (node.haloSprite.material as THREE.SpriteMaterial).dispose();
    if (node.secondaryHaloSprite) {
      (node.secondaryHaloSprite.material as THREE.SpriteMaterial).dispose();
    }
    (node.labelSprite.material as THREE.SpriteMaterial).dispose();
    node.trailGeo.dispose();
    node.trailMat.dispose();
  }

  public activateReticle(memberId: string, durationSec = 3.5): void {
    this.reticleTargetId = memberId;
    this.reticleRemaining = durationSec;
  }

  public setHoveredMemberId(memberId: string | null): void {
    this.hoveredId = memberId;
  }

  public getMemberWorldPosition(memberId: string, out: THREE.Vector3): boolean {
    const node = this.nodes.get(memberId);
    if (!node) return false;
    out.copy(node.worldPos);
    return true;
  }

  public pickMemberAtNDC(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
    isTouch: boolean
  ): SquadMember | null {
    if (this.orderedNodes.length === 0) return null;

    const pointerPxX = (ndcX * 0.5 + 0.5) * viewportW;
    const pointerPxY = (-ndcY * 0.5 + 0.5) * viewportH;
    const hitRadiusPx = isTouch ? 38 : 28;

    let bestNode: SquadBallNode | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const node of this.orderedNodes) {
      if (!node.group.visible) continue;
      this.tmpNdc.copy(node.worldPos).project(camera);
      if (this.tmpNdc.z < -1 || this.tmpNdc.z > 1) continue;

      const sx = (this.tmpNdc.x * 0.5 + 0.5) * viewportW;
      const sy = (-this.tmpNdc.y * 0.5 + 0.5) * viewportH;

      const dx = sx - pointerPxX;
      const dyOrb = sy - pointerPxY;
      const dyPill = sy - 16 - pointerPxY;
      const distPx = Math.min(
        Math.hypot(dx, dyOrb),
        Math.hypot(dx, dyPill) * 1.05
      );

      if (distPx <= hitRadiusPx) {
        const score = distPx + (this.tmpNdc.z + 1) * 18;
        if (score < bestScore) {
          bestScore = score;
          bestNode = node;
        }
      }
    }

    return bestNode ? bestNode.member : null;
  }

  /**
   * Compute radiant Champion Quad / Diamond formation position for each surviving winner (1..4)
   * hovering heroically in front of the Super FROZEN core on 390x844 mobile & 1440x900 desktop.
   */
  private computeWinnerQuadPos(
    winnerIndex: number,
    winnerCount: number,
    out: THREE.Vector3
  ): void {
    const perchDist = this.isPortrait ? 3.45 : 3.85;
    const floatBob = Math.sin(this.simTime * 1.9 + winnerIndex * 1.45) * 0.1;

    let ox = 0;
    let oy = -1.35;

    if (winnerCount === 1) {
      ox = 0;
      oy = -1.4;
    } else if (winnerCount === 2) {
      const dx = this.isPortrait ? 1.65 : 3.1;
      ox = winnerIndex === 0 ? -dx : dx;
      oy = -1.25;
    } else if (winnerCount === 3) {
      const dx = this.isPortrait ? 1.65 : 3.2;
      if (winnerIndex === 0) {
        ox = 0;
        oy = this.isPortrait ? 1.2 : 1.3;
      } else {
        ox = winnerIndex === 1 ? -dx : dx;
        oy = -1.65;
      }
    } else {
      // 4-Winner Radiant 2x2 Champion Quad (Portrait) / Heroic Wide Quad-Diamond (Desktop)
      const slot = winnerIndex % 4;
      const isTop = slot < 2;
      const isRight = slot % 2 === 1;
      const dx = this.isPortrait ? 1.62 : isTop ? 3.55 : 2.55;
      ox = isRight ? dx : -dx;
      oy = isTop ? 1.22 : -1.72;
    }

    out
      .copy(this.tmpCamDir)
      .multiplyScalar(-perchDist)
      .addScaledVector(this.tmpCamRight, ox)
      .addScaledVector(this.tmpCamUp, oy + floatBob);
  }

  /**
   * 2 clean curved rows overhead for the 25 real-avatar teammates during Cryo-Clash Gauntlet.
   * Zero edge clipping on 390x844 mobile portrait!
   */
  private computeGallerySlotPos(
    queueIndex: number,
    queueTotal: number,
    out: THREE.Vector3
  ): void {
    const perRow = this.isPortrait ? 12 : 13;
    const row = Math.floor(queueIndex / perRow);
    const col = queueIndex % perRow;
    const itemsInRow = Math.min(perRow, Math.max(1, queueTotal - row * perRow));
    const u = itemsInRow <= 1 ? 0 : (col / (itemsInRow - 1)) * 2 - 1;

    if (row < 2) {
      const halfSpanX = this.isPortrait ? 3.85 : 6.7;
      const baseRowY = this.isPortrait
        ? 2.75 + row * 1.15
        : 2.35 + row * 1.05;
      const archCurve = (1 - u * u) * (this.isPortrait ? 0.52 : 0.45);
      const zFront = 1.65 - row * 0.65;

      out
        .copy(this.tmpCamDir)
        .multiplyScalar(-zFront)
        .addScaledVector(this.tmpCamRight, u * halfSpanX)
        .addScaledVector(this.tmpCamUp, baseRowY + archCurve);
    } else {
      const reserveIdx = queueIndex - perRow * 2;
      const reserveAngle = (reserveIdx * 0.48 + this.simTime * 0.25) % Math.PI;
      const rx = this.isPortrait ? 4.2 : 7.2;
      const ry = this.isPortrait ? 4.9 : 3.9;
      out
        .copy(this.tmpCamDir)
        .multiplyScalar(1.8)
        .addScaledVector(this.tmpCamRight, Math.cos(reserveAngle) * rx)
        .addScaledVector(this.tmpCamUp, ry + Math.sin(reserveAngle) * 0.9);
    }
  }

  private advanceBattleStateMachine(
    dt: number,
    reducedMotion: boolean
  ): void {
    if (this.battleStage === 'inactive' || this.battleStage === 'done') {
      return;
    }

    this.battlePhaseElapsed += dt;

    if (this.battleStage === 'align') {
      if (this.battleLineup.length === 0 && this.orderedNodes.length > 0) {
        return;
      }

      const alignDur = reducedMotion ? 0.75 : 1.58;
      if (this.battlePhaseElapsed >= alignDur) {
        if (this.battleRounds.length === 0) {
          this.battleStage = 'done';
          this.callbacks.onRoundChange?.(null, 'done');
          if (!this.battleCompleteSent) {
            this.battleCompleteSent = true;
            this.callbacks.onBattleComplete?.();
          }
          return;
        }

        this.battleRoundIndex = 0;
        this.enterBattleRound(0, reducedMotion);
      }
      return;
    }

    const round = this.battleRounds[this.battleRoundIndex];
    if (!round) {
      this.finishBattleGauntlet(null);
      return;
    }

    if (this.battleStage === 'duel') {
      if (this.battlePhaseElapsed >= this.battleTiming.duelDur) {
        this.battleStage = 'launch';
        this.battlePhaseElapsed = 0;
      }
      return;
    }

    if (this.battleStage === 'launch') {
      if (this.battlePhaseElapsed >= this.battleTiming.launchDur) {
        // CRYO-CLASH IMPACT MOMENT!
        const loserId = round.eliminated.id;
        const survivorId = round.survivor.id;
        this.eliminatedSet.add(loserId);
        this.winStreaks.set(survivorId, round.survivorStreak);

        const tierColorHex = TIER_VISUALS[round.eliminated.tier].shardHex;
        this.callbacks.onRoundChange?.(round, 'clash');
        this.callbacks.onImpact?.(this.tmpImpactPos, tierColorHex, round.isFinal);

        this.battleStage = 'aftermath';
        this.battlePhaseElapsed = 0;
      }
      return;
    }

    if (this.battleStage === 'aftermath') {
      if (this.battlePhaseElapsed >= this.battleTiming.aftermathDur) {
        if (this.battleRoundIndex + 1 < this.battleRounds.length) {
          this.battleRoundIndex++;
          this.enterBattleRound(this.battleRoundIndex, reducedMotion);
        } else {
          this.finishBattleGauntlet(round);
        }
      }
    }
  }

  private enterBattleRound(roundIdx: number, reducedMotion: boolean): void {
    const round = this.battleRounds[roundIdx];
    if (!round) {
      this.finishBattleGauntlet(null);
      return;
    }
    this.battleStage = 'duel';
    this.battlePhaseElapsed = 0;
    this.battleTiming = this.computeRoundTiming(round, reducedMotion);

    if (round.isFinal && !this.finalSignalSent) {
      this.finalSignalSent = true;
      this.callbacks.onEnterFinal?.();
    }

    this.refreshAllVariants();
    this.callbacks.onRoundChange?.(round, 'duel');
  }

  private finishBattleGauntlet(lastRound: BattleRound | null): void {
    this.battleStage = 'done';
    this.callbacks.onRoundChange?.(lastRound, 'done');
    if (!this.battleCompleteSent) {
      this.battleCompleteSent = true;
      this.callbacks.onBattleComplete?.();
    }
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    cameraDistance: number,
    stageParams: StageVisualParams,
    reducedMotion: boolean
  ): void {
    const motionScale = reducedMotion ? 0.16 : 1.0;
    this.simTime += dt * motionScale;

    this.orbitSpeedCurrent = damp(
      this.orbitSpeedCurrent,
      stageParams.orbitSpeedMultiplier,
      3.5,
      dt
    );
    this.trailLengthCurrent = damp(
      this.trailLengthCurrent,
      reducedMotion ? 0.08 : stageParams.trailLength,
      3.8,
      dt
    );

    const isBattle = this.stage === 'roulette';
    const isCrowned = this.stage === 'crowned';

    this.battleBlend = damp(this.battleBlend, isBattle ? 1.0 : 0.0, 5.2, dt);
    this.crownedBlend = damp(
      this.crownedBlend,
      isCrowned ? 1.0 : 0.0,
      2.8,
      dt
    );

    camera.getWorldDirection(this.tmpCamDir);
    this.tmpCamRight.crossVectors(this.tmpCamDir, camera.up).normalize();
    this.tmpCamUp.crossVectors(this.tmpCamRight, this.tmpCamDir).normalize();

    // Perspective-safe foreground 1v1 Cryo-Clash Duel Pads (unclipped on 390x844 even at isFinal zoom!)
    const duelZ = this.isPortrait ? 3.55 : 3.65;
    const duelY = this.isPortrait ? -1.16 : -1.06;
    const duelHalfX = this.isPortrait ? 1.62 : 3.25;

    this.tmpImpactPos
      .copy(this.tmpCamDir)
      .multiplyScalar(-duelZ)
      .addScaledVector(this.tmpCamUp, duelY);
    this.tmpLeftPad
      .copy(this.tmpImpactPos)
      .addScaledVector(this.tmpCamRight, -duelHalfX);
    this.tmpRightPad
      .copy(this.tmpImpactPos)
      .addScaledVector(this.tmpCamRight, duelHalfX);

    const trackBoost =
      (1.0 + stageParams.glitchIntensity * 0.65) *
      (1.0 - this.battleBlend * 0.72);
    for (let i = 0; i < this.trackMats.length; i++) {
      this.trackMats[i].uniforms.uTime.value =
        this.simTime * (0.65 + stageParams.frameSpinSpeed * 0.55);
      this.trackMats[i].uniforms.uBoost.value = Math.max(0.1, trackBoost);
    }

    const distScale = THREE.MathUtils.clamp(cameraDistance / 17.5, 0.85, 1.85);
    const basePillH = (this.isCompactMobile ? 0.56 : 0.5) * distScale;

    if (isBattle) {
      this.advanceBattleStateMachine(dt, reducedMotion);
    }

    // Active sticky-side Left vs Right fighter lookup
    const activeRound =
      isBattle &&
      this.battleStage !== 'align' &&
      this.battleStage !== 'inactive'
        ? this.battleRounds[this.battleRoundIndex] ?? null
        : null;
    const leftId = activeRound?.leftFighter.id ?? null;
    const rightId = activeRound?.rightFighter.id ?? null;

    // Ordered overhead Gallery Queue for remaining non-dueling teammates
    const queueSlotMap = new Map<string, number>();
    let queueTotal = 0;
    if (isBattle && this.battleLineup.length > 0) {
      for (const m of this.battleLineup) {
        if (this.eliminatedSet.has(m.id)) continue;
        if (
          this.battleStage !== 'align' &&
          (m.id === leftId || m.id === rightId)
        ) {
          continue;
        }
        queueSlotMap.set(m.id, queueTotal++);
      }
    }

    this.tmpSunViewPos.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);

    const maxLabels = this.isCompactMobile ? 16 : 25;
    const totalCount = this.orderedNodes.length;
    const needLod = !isBattle && totalCount > maxLabels;

    const winnerNodesFound: SquadBallNode[] = [];
    let reticleNodeFound: SquadBallNode | null = null;
    const isFinalAftermathOrDone =
      isBattle &&
      ((this.battleStage === 'aftermath' && Boolean(activeRound?.isFinal)) ||
        this.battleStage === 'done');

    // Step A: Update positions, scales, real-avatar medallions, halos & trails
    for (let i = 0; i < totalCount; i++) {
      const node = this.orderedNodes[i];
      const track = CRYO_TRACKS[node.trackIndex];

      const omega = track.angularSpeed * this.orbitSpeedCurrent * motionScale;
      node.currentAngle += dt * omega;
      computeOrbitPoint(
        node.trackIndex,
        node.currentAngle,
        this.tmpOrbitPos,
        node.radiusJitter,
        node.verticalOffset
      );

      if (isBattle && this.eliminatedSet.has(node.id)) {
        node.group.visible = false;
        node.trailLine.visible = false;
        continue;
      }
      node.group.visible = true;

      let targetScaleMul = 1.0;
      let isDuelLeft = false;
      let isDuelRight = false;
      let duelistHaloBoost = 1.0;

      // Sticky-Side 1v1 Cryo-Clash Arena Positioning
      if (isBattle && this.battleStage !== 'inactive') {
        isDuelLeft = leftId !== null && node.id === leftId;
        isDuelRight = rightId !== null && node.id === rightId;

        if (this.battleStage === 'align') {
          const slot = queueSlotMap.get(node.id) ?? i;
          this.computeGallerySlotPos(
            slot,
            Math.max(1, queueTotal),
            this.tmpTargetPos
          );
          node.battlePos.lerp(this.tmpTargetPos, 1 - Math.exp(-5.5 * dt));
          this.tmpOrbitPos.copy(node.battlePos);
          targetScaleMul = this.isPortrait ? 1.12 : 1.04;
        } else if (isDuelLeft || isDuelRight) {
          const isFinal = Boolean(activeRound?.isFinal);
          const streak = this.winStreaks.get(node.id) ?? 0;
          const powerScale = Math.min(0.32, streak * 0.045);
          targetScaleMul =
            (this.isPortrait ? 2.55 : 2.3) +
            (isFinal ? 0.52 : 0) +
            powerScale;
          duelistHaloBoost = isFinal ? 1.95 : 1.48;

          const pad = isDuelLeft ? this.tmpLeftPad : this.tmpRightPad;
          const sideSign = isDuelLeft ? -1 : 1;

          if (this.battleStage === 'duel') {
            const p = Math.min(
              1,
              this.battlePhaseElapsed / Math.max(0.05, this.battleTiming.duelDur)
            );
            this.tmpTargetPos.copy(pad);
            if (p > 0.52) {
              const chargeT = (p - 0.52) / 0.48;
              this.tmpTargetPos.addScaledVector(
                this.tmpCamRight,
                sideSign * chargeT * (isFinal ? 0.5 : 0.34)
              );
              if (!reducedMotion) {
                const vib = chargeT * (isFinal ? 0.14 : 0.085);
                this.tmpTargetPos
                  .addScaledVector(
                    this.tmpCamRight,
                    Math.sin(this.simTime * 78 + sideSign) * vib
                  )
                  .addScaledVector(
                    this.tmpCamUp,
                    Math.cos(this.simTime * 92) * vib
                  );
              }
              duelistHaloBoost *= 1.0 + chargeT * 0.68;
            }
            const followRate = p < 0.52 ? 12.5 : 22.0;
            node.battlePos.lerp(
              this.tmpTargetPos,
              1 - Math.exp(-followRate * dt)
            );
            this.tmpOrbitPos.copy(node.battlePos);
          } else if (this.battleStage === 'launch') {
            const p = Math.min(
              1,
              this.battlePhaseElapsed /
                Math.max(0.04, this.battleTiming.launchDur)
            );
            const rush = p * p * p;
            this.tmpTargetPos
              .copy(pad)
              .addScaledVector(this.tmpCamRight, sideSign * 0.3)
              .lerp(this.tmpImpactPos, rush);
            this.tmpTargetPos.addScaledVector(
              this.tmpCamRight,
              sideSign * (1 - rush) * 0.2
            );
            node.battlePos.copy(this.tmpTargetPos);
            this.tmpOrbitPos.copy(node.battlePos);
            duelistHaloBoost *= 1.9;
          } else if (this.battleStage === 'aftermath') {
            const p = Math.min(
              1,
              this.battlePhaseElapsed /
                Math.max(0.05, this.battleTiming.aftermathDur)
            );
            // On Final Cut (5 -> 4), sweep straight toward this champion's Quad slot;
            // otherwise rebound cleanly to its OWN winning side (Left OR Right!)
            if (activeRound?.isFinal && this.winnerIdSet.has(node.id)) {
              const wIdx = this.winnerOrderMap.get(node.id) ?? 0;
              this.computeWinnerQuadPos(
                wIdx,
                Math.max(1, this.winnerIds.length),
                this.tmpTargetPos
              );
              node.battlePos.lerp(this.tmpTargetPos, 1 - Math.exp(-5.2 * dt));
              targetScaleMul = this.isPortrait ? 2.15 : 2.1;
            } else {
              const targetAfter =
                activeRound?.survivingSide === 'right'
                  ? this.tmpRightPad
                  : this.tmpLeftPad;
              node.battlePos.lerp(targetAfter, 1 - Math.exp(-7.5 * dt));
            }
            this.tmpOrbitPos.copy(node.battlePos);
            targetScaleMul *= 1.0 + Math.sin(p * Math.PI) * 0.22;
            duelistHaloBoost *= 1.7;
          } else if (this.battleStage === 'done') {
            if (this.winnerIdSet.has(node.id)) {
              const wIdx = this.winnerOrderMap.get(node.id) ?? 0;
              this.computeWinnerQuadPos(
                wIdx,
                Math.max(1, this.winnerIds.length),
                this.tmpTargetPos
              );
              node.battlePos.lerp(this.tmpTargetPos, 1 - Math.exp(-6.0 * dt));
              targetScaleMul = this.isPortrait ? 2.15 : 2.1;
            } else {
              node.battlePos.lerp(this.tmpImpactPos, 1 - Math.exp(-6.0 * dt));
              targetScaleMul *= 1.2;
            }
            this.tmpOrbitPos.copy(node.battlePos);
          }
        } else if (isFinalAftermathOrDone && this.winnerIdSet.has(node.id)) {
          // The other 3 gallery survivors sweep down smoothly into the 2x2 Champion Quad alongside the 4th survivor!
          const wIdx = this.winnerOrderMap.get(node.id) ?? 0;
          this.computeWinnerQuadPos(
            wIdx,
            Math.max(1, this.winnerIds.length),
            this.tmpTargetPos
          );
          node.battlePos.lerp(this.tmpTargetPos, 1 - Math.exp(-4.8 * dt));
          this.tmpOrbitPos.copy(node.battlePos);
          targetScaleMul = this.isPortrait ? 2.15 : 2.1;
          duelistHaloBoost = 1.65;
        } else {
          // Waiting teammate in overhead Battle Gallery Arc
          const slot = queueSlotMap.get(node.id) ?? 0;
          this.computeGallerySlotPos(
            slot,
            Math.max(1, queueTotal),
            this.tmpTargetPos
          );
          this.tmpTargetPos.addScaledVector(
            this.tmpCamUp,
            Math.sin(this.simTime * 2.8 + slot * 0.65) * 0.055
          );
          node.battlePos.lerp(this.tmpTargetPos, 1 - Math.exp(-7.0 * dt));
          this.tmpOrbitPos.copy(node.battlePos);
          targetScaleMul = this.isPortrait ? 1.02 : 0.94;
        }
      }

      // Crowned Coronation Formation (Radiant 2x2 / Diamond 4-Winner Champion Quad!)
      if (this.crownedBlend > 0.002 && !isBattle) {
        const isWinner = this.winnerIdSet.has(node.id);

        if (isWinner) {
          const wIdx = this.winnerOrderMap.get(node.id) ?? 0;
          this.computeWinnerQuadPos(
            wIdx,
            Math.max(1, this.winnerIds.length),
            this.tmpCrownedPos
          );
          if (node.battlePosInitialized) {
            node.battlePos.lerp(this.tmpCrownedPos, 1 - Math.exp(-5.0 * dt));
            this.tmpOrbitPos.copy(node.battlePos);
          } else {
            this.tmpOrbitPos.lerp(this.tmpCrownedPos, this.crownedBlend);
          }
        } else {
          // Eliminated fighters settle softly into a distant muted celebratory frost ring
          const celAngle = node.celebrationAngle + this.simTime * 0.12;
          const cr = node.celebrationRadius + 0.45;
          this.tmpCrownedPos
            .set(
              Math.cos(celAngle) * cr,
              Math.sin(celAngle * 2.0) * 0.55,
              Math.sin(celAngle) * cr
            )
            .applyQuaternion(CRYO_TRACK_QUATS[node.trackIndex]);
          this.tmpOrbitPos.lerp(this.tmpCrownedPos, this.crownedBlend);
        }
      }

      node.worldPos.copy(this.tmpOrbitPos);
      node.group.position.copy(node.worldPos);

      const isWinner = this.winnerIdSet.has(node.id);
      const isHovered = node.id === this.hoveredId;
      const isLeader =
        node.member.tier === 'owner' || node.member.tier === 'founder';

      const winnerQuadScale =
        this.winnerIds.length <= 1 ? 2.8 : this.isPortrait ? 2.18 : 2.15;
      const desiredScale =
        isWinner && isCrowned
          ? winnerQuadScale
          : isBattle
            ? targetScaleMul
            : isHovered
              ? 1.4
              : isLeader
                ? 1.12
                : 1.0;

      node.hoverScale = damp(node.hoverScale, desiredScale, 10.5, dt);

      const finalOrbScale = node.baseRadius * node.hoverScale;
      node.orbMesh.scale.setScalar(finalOrbScale);

      const photoScale = finalOrbScale * 2.46;
      node.photoSprite.scale.set(photoScale, photoScale, 1);

      const haloMul =
        isWinner && isCrowned
          ? 5.6
          : isDuelLeft || isDuelRight
            ? 4.6 * duelistHaloBoost
            : isHovered
              ? 5.2
              : isLeader
                ? 5.0
                : 4.0 + stageParams.glitchIntensity * 0.85;
      const haloSize = finalOrbScale * haloMul;
      node.haloSprite.scale.set(haloSize, haloSize, 1);

      if (node.secondaryHaloSprite) {
        const pulse = 1.0 + Math.sin(this.simTime * 3.2 + i) * 0.14;
        node.secondaryHaloSprite.scale.setScalar(haloSize * 1.18 * pulse);
      }

      // Speed Trails & Battle Launch Streaks
      const showLaunchStreak =
        isBattle &&
        (isDuelLeft || isDuelRight) &&
        this.battleStage === 'launch';

      if (showLaunchStreak) {
        node.trailLine.visible = true;
        const pad = isDuelLeft ? this.tmpLeftPad : this.tmpRightPad;
        for (let s = 0; s < TRAIL_SEGMENTS; s++) {
          const frac = s / (TRAIL_SEGMENTS - 1);
          this.tmpTrailPos.copy(node.worldPos).lerp(pad, frac * 0.85);
          node.trailPositions[s * 3] = this.tmpTrailPos.x;
          node.trailPositions[s * 3 + 1] = this.tmpTrailPos.y;
          node.trailPositions[s * 3 + 2] = this.tmpTrailPos.z;
        }
        node.trailGeo.attributes.position.needsUpdate = true;
        node.trailMat.opacity = 0.96;
      } else if (!isBattle && this.crownedBlend < 0.85) {
        node.trailLine.visible = true;
        const trailArc =
          (0.16 + this.trailLengthCurrent * 0.72) *
          (0.65 + track.angularSpeed * 1.3);

        for (let s = 0; s < TRAIL_SEGMENTS; s++) {
          const frac = s / (TRAIL_SEGMENTS - 1);
          computeOrbitPoint(
            node.trackIndex,
            node.currentAngle - frac * trailArc,
            this.tmpTrailPos,
            node.radiusJitter,
            node.verticalOffset
          );
          node.trailPositions[s * 3] = this.tmpTrailPos.x;
          node.trailPositions[s * 3 + 1] = this.tmpTrailPos.y;
          node.trailPositions[s * 3 + 2] = this.tmpTrailPos.z;
        }
        node.trailGeo.attributes.position.needsUpdate = true;
        node.trailMat.opacity =
          (0.2 + this.trailLengthCurrent * 0.62) *
          (1 - this.crownedBlend * 0.8);
      } else {
        node.trailLine.visible = false;
      }

      // True Z-Depth Layering around the Cryo-Breach Medallion (renderOrder 10)
      this.tmpViewPos
        .copy(node.worldPos)
        .applyMatrix4(camera.matrixWorldInverse);
      node.lastDepthOrder = this.tmpViewPos.z;
      const inFrontOfCore =
        isBattle ||
        (isCrowned && isWinner) ||
        this.tmpViewPos.z >= this.tmpSunViewPos.z - 0.15;

      const isActiveFighter = isDuelLeft || isDuelRight;
      node.haloSprite.renderOrder = isActiveFighter
        ? 15
        : inFrontOfCore
          ? 12
          : 4;
      if (node.secondaryHaloSprite) {
        node.secondaryHaloSprite.renderOrder = isActiveFighter
          ? 14
          : inFrontOfCore
            ? 11
            : 3;
      }
      node.orbMesh.renderOrder = isActiveFighter
        ? 15
        : inFrontOfCore
          ? 12
          : 5;
      node.photoSprite.renderOrder = isActiveFighter
        ? 16
        : inFrontOfCore
          ? 13
          : 6;
      node.trailLine.renderOrder = isActiveFighter
        ? 15
        : inFrontOfCore
          ? 12
          : 4;

      const photoMat = node.photoSprite.material as THREE.SpriteMaterial;
      const targetPhotoOpacity =
        isCrowned && !isWinner ? 0.36 : inFrontOfCore ? 1.0 : 0.66;
      photoMat.opacity = damp(photoMat.opacity, targetPhotoOpacity, 8.0, dt);

      if (isWinner) winnerNodesFound.push(node);
      if (this.reticleTargetId && node.id === this.reticleTargetId) {
        reticleNodeFound = node;
      }
    }

    // Step B: Smart Label Density Selection
    let allowedSet: Set<string> | null = null;
    if (isBattle) {
      allowedSet = new Set<string>();
      if (leftId) allowedSet.add(leftId);
      if (rightId) allowedSet.add(rightId);
      if (isFinalAftermathOrDone) {
        for (const wid of this.winnerIds) allowedSet.add(wid);
      } else if (this.battleStage === 'align') {
        const alignCap = this.isPortrait ? 6 : 10;
        for (let k = 0; k < Math.min(alignCap, this.battleLineup.length); k++) {
          allowedSet.add(this.battleLineup[k].id);
        }
      }
    } else if (isCrowned && this.winnerIds.length > 0) {
      // Spotlight all 4 surviving champions' pills cleanly on Coronation!
      allowedSet = new Set<string>(this.winnerIds);
      if (this.hoveredId) allowedSet.add(this.hoveredId);
    } else if (needLod) {
      allowedSet = new Set<string>();
      for (const wid of this.winnerIds) allowedSet.add(wid);
      if (this.hoveredId) allowedSet.add(this.hoveredId);
      if (this.reticleTargetId) allowedSet.add(this.reticleTargetId);

      const byFront = [...this.orderedNodes].sort(
        (a, b) => b.lastDepthOrder - a.lastDepthOrder
      );
      for (const p of byFront) {
        if (allowedSet.size >= maxLabels) break;
        allowedSet.add(p.id);
      }
    }

    // Step C: Apply Z-depth fade, final10 clarity & unclipped 390px duelist/quad pill bounds
    const isFinal10 = this.stage === 'final10';

    for (let i = 0; i < totalCount; i++) {
      const node = this.orderedNodes[i];
      if (!node.group.visible) {
        node.labelSprite.visible = false;
        continue;
      }

      const isDuelist =
        isBattle && (node.id === leftId || node.id === rightId);
      const isCrownHero = this.winnerIdSet.has(node.id) && isCrowned;
      const isSpecial =
        isDuelist ||
        isCrownHero ||
        node.id === this.hoveredId ||
        node.id === this.reticleTargetId;

      const visible = !allowedSet || allowedSet.has(node.id);
      node.labelSprite.visible = visible;
      if (!visible) continue;

      this.tmpViewPos
        .copy(node.worldPos)
        .applyMatrix4(camera.matrixWorldInverse);
      const relZ = this.tmpViewPos.z - this.tmpSunViewPos.z;
      const xyFromCore = Math.hypot(
        this.tmpViewPos.x - this.tmpSunViewPos.x,
        this.tmpViewPos.y - this.tmpSunViewPos.y
      );

      let targetOpacity = 1.0;
      if (isFinal10) {
        targetOpacity = isSpecial ? 0.24 : 0.14;
      } else if (!isBattle && !isCrownHero && relZ < -0.25) {
        const behindFactor = THREE.MathUtils.clamp(-relZ / 5.5, 0, 1);
        const silhouetteMask = THREE.MathUtils.clamp(
          1 - (xyFromCore - 1.55) / 1.9,
          0,
          1
        );
        targetOpacity = THREE.MathUtils.lerp(
          0.8 - behindFactor * 0.34,
          0.16,
          silhouetteMask
        );
      }

      if (isCrowned && !isCrownHero) {
        targetOpacity *= 0.34;
      }
      if (isSpecial && !isFinal10) {
        targetOpacity = Math.max(targetOpacity, 0.96);
      }

      const lMat = node.labelSprite.material as THREE.SpriteMaterial;
      lMat.opacity = damp(lMat.opacity, targetOpacity, 10.0, dt);

      const depthBoost =
        isBattle || isCrownHero
          ? 1.0
          : THREE.MathUtils.clamp(1.0 + relZ * 0.032, 0.78, 1.16);
      const pillBoost = isCrownHero
        ? this.isPortrait
          ? 0.94
          : 1.24
        : isDuelist
          ? this.isPortrait
            ? 0.92
            : 1.2
          : node.id === this.hoveredId
            ? 1.22
            : 1.0;

      let pillH = basePillH * depthBoost * pillBoost;
      let pillW = pillH * node.labelAspect;
      // Guarantee 100% unclipped duelist & 2x2 Champion Quad pills on 390x844 mobile portrait!
      if ((isDuelist || isCrownHero) && this.isPortrait && pillW > 2.7) {
        const clampRatio = 2.7 / pillW;
        pillW = 2.7;
        pillH *= clampRatio;
      }
      node.labelSprite.scale.set(pillW, pillH, 1);

      const orbR = node.orbMesh.scale.y;
      if (isDuelist || isCrownHero) {
        node.labelSprite.position.y = -(orbR * 1.16 + pillH * 0.62 + 0.14);
      } else {
        node.labelSprite.position.y = -(orbR * 1.14 + pillH * 0.56 + 0.12);
      }

      node.labelSprite.renderOrder =
        isDuelist || isCrownHero
          ? 18
          : isSpecial && relZ >= -0.2
            ? 16
            : relZ >= -0.15
              ? 15
              : 7;
    }

    // Step D: Attach 4 Radiant Cyan + Crimson Coronation Halos & Beacons to ALL 4 Surviving Champions!
    const showCoronationHalos =
      (this.crownedBlend > 0.05 && !isBattle) || isFinalAftermathOrDone;
    const haloScaleBase = isBattle
      ? 0.92
      : 0.55 + this.crownedBlend * 0.55;

    for (let w = 0; w < this.winnerMarkers.length; w++) {
      const marker = this.winnerMarkers[w];
      const wNode = showCoronationHalos ? winnerNodesFound[w] : undefined;
      if (wNode && wNode.group.visible) {
        marker.group.visible = true;
        marker.group.position.copy(wNode.worldPos);
        marker.group.scale.setScalar(haloScaleBase);
        marker.ringCyan.rotation.z += dt * (1.28 + w * 0.1) * motionScale;
        marker.ringCrimson.rotation.y -= dt * (1.02 + w * 0.08) * motionScale;
        const winPulse = 1.0 + Math.sin(this.simTime * 3.4 + w * 1.2) * 0.14;
        marker.beacon.scale.setScalar(2.75 * winPulse);
      } else {
        marker.group.visible = false;
      }
    }

    // Step E: Crimson/Cyan Tactical Lock-On Reticle (focusMemberId)
    if (
      this.reticleRemaining > 0 &&
      reticleNodeFound &&
      reticleNodeFound.group.visible
    ) {
      this.reticleRemaining = Math.max(0, this.reticleRemaining - dt);
      const fadeIn = Math.min(1, (3.5 - this.reticleRemaining) / 0.28);
      const fadeOut = Math.min(1, this.reticleRemaining / 0.55);
      const opacity = Math.min(fadeIn, fadeOut);

      this.reticleMesh.visible = opacity > 0.01;
      this.reticleMesh.position.copy(reticleNodeFound.worldPos);
      this.tmpQuat.copy(camera.quaternion);
      this.reticleMesh.quaternion.copy(this.tmpQuat);
      const retScale = (1.35 + (1 - fadeIn) * 0.9) * distScale;
      this.reticleMesh.scale.setScalar(retScale);
      this.reticleMat.uniforms.uTime.value = this.simTime;
      this.reticleMat.uniforms.uOpacity.value = opacity;
    } else {
      this.reticleMesh.visible = false;
      this.reticleMat.uniforms.uOpacity.value = 0;
      if (this.reticleRemaining <= 0) {
        this.reticleTargetId = null;
      }
    }
  }

  public dispose(): void {
    for (let i = 0; i < this.trackLines.length; i++) {
      this.trackLines[i].geometry.dispose();
      this.trackMats[i].dispose();
    }
    this.sharedSphereGeo.dispose();
    for (const mat of Object.values(this.tierOrbMats)) {
      mat.dispose();
    }
    this.winnerOrbMat.dispose();

    for (const node of this.nodes.values()) {
      this.destroyMemberNode(node);
    }
    this.nodes.clear();
    this.orderedNodes = [];

    this.winnerRingGeoCyan.dispose();
    this.winnerRingGeoCrimson.dispose();
    for (const marker of this.winnerMarkers) {
      (marker.ringCyan.material as THREE.Material).dispose();
      (marker.ringCrimson.material as THREE.Material).dispose();
      (marker.beacon.material as THREE.Material).dispose();
    }

    this.reticleMesh.geometry.dispose();
    this.reticleMat.dispose();
  }
}
