export type Language = 'en' | 'my';

export type CountdownStage =
  | 'calm'
  | 'ignition'
  | 'hyperdrive'
  | 'final10'
  | 'roulette'
  | 'crowned';

export type BattlePhase = 'align' | 'duel' | 'clash' | 'done';

export type BattleSide = 'left' | 'right';

export type PrizeChoice = 'premium_3m' | 'telegram_nft';

export type SquadTier = 'owner' | 'founder' | 'admin' | 'member';

export interface SquadMember {
  id: string;
  peerId: string;
  slug: string;
  displayName: string;
  shortLabel: string;
  username: string | null;
  telegramUrl: string | null;
  role: string | null;
  tier: SquadTier;
  /** Relative path under public/ e.g. 'avatars/hobo.webp' — resolve via `${import.meta.env.BASE_URL}${member.avatarPath}` */
  avatarPath: string;
  orbitSeed: number;
}

export interface BattleRound {
  roundIndex: number;
  totalRounds: number;
  leftFighter: SquadMember;
  rightFighter: SquadMember;
  survivor: SquadMember;
  eliminated: SquadMember;
  survivingSide: BattleSide;
  incomingSide: BattleSide;
  survivorStreak: number;
  remainingAfter: number;
  isFinal: boolean;
}

export interface DrawResult {
  winners: SquadMember[];
  winner: SquadMember;
  winnerIndices: number[];
  winnerIndex: number;
  winnerCount: number;
  totalMembers: number;
  drawHash: string;
  drawnAtMs: number;
  canonicalPayload: string;
  battleLineup: SquadMember[];
  battleRounds: BattleRound[];
}

export interface SolarSystemCanvasProps {
  members: SquadMember[];
  stage: CountdownStage;
  secondsRemaining: number;
  focusMemberId: string | null;
  onFocusHandled?: () => void;
  winnerIds: string[];
  battleLineup?: SquadMember[];
  battleRounds?: BattleRound[];
  onBattleRoundChange?: (round: BattleRound | null, phase: BattlePhase) => void;
  onBattleImpact?: (isFinal: boolean) => void;
  onBattleComplete?: () => void;
  onSelectMember?: (member: SquadMember) => void;
  reducedMotion?: boolean;
}
