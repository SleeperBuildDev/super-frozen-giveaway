import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Check,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Flame,
  Gem,
  Lock,
  RotateCcw,
  ShieldCheck,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import type {
  BattlePhase,
  BattleRound,
  CountdownStage,
  DrawResult,
  Language,
  PrizeChoice,
} from '../types/giveaway';
import { SQUAD_BRAND_NAME } from '../data/roster';
import { TRANSLATIONS } from '../i18n/translations';
import { soundEngine } from '../lib/soundEngine';

export interface WinnerOverlayProps {
  lang: Language;
  stage: CountdownStage;
  drawResult: DrawResult | null;
  battlePhase: BattlePhase | null;
  currentRound: BattleRound | null;
  impactTick: number;
  selectedPrize: PrizeChoice;
  onSelectPrize: (choice: PrizeChoice) => void;
  isSimulationMode: boolean;
  hiddenByUser: boolean;
  onDismissTo3D: () => void;
  onReplayBattle: () => void;
  onExitSimulation?: () => void;
  reducedMotion: boolean;
}

function formatMmtDrawStamp(ms: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Yangon',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return 'Dec 31, 00:00:00';
  }
}

export function WinnerOverlay({
  lang,
  stage,
  drawResult,
  battlePhase,
  currentRound,
  impactTick,
  selectedPrize,
  onSelectPrize,
  isSimulationMode,
  hiddenByUser,
  onDismissTo3D,
  onReplayBattle,
  onExitSimulation,
  reducedMotion,
}: WinnerOverlayProps) {
  const t = TRANSLATIONS[lang];
  const base = import.meta.env.BASE_URL || '/';
  const [copiedProof, setCopiedProof] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const vsBarRef = useRef<HTMLDivElement | null>(null);
  const elimFlashRef = useRef<HTMLDivElement | null>(null);

  // Kinetic impact pulse on top VS bar + elimination banner when 3D photo balls smash
  useEffect(() => {
    if (stage !== 'roulette' || impactTick === 0 || reducedMotion) return;
    const vsEl = vsBarRef.current;
    if (vsEl) {
      gsap.fromTo(
        vsEl,
        { scale: 1.045, borderColor: 'rgba(255, 26, 53, 0.95)' },
        {
          scale: 1,
          borderColor: 'rgba(34, 236, 255, 0.36)',
          duration: 0.32,
          ease: 'power2.out',
          overwrite: 'auto',
        },
      );
    }
    const flashEl = elimFlashRef.current;
    if (flashEl) {
      gsap.fromTo(
        flashEl,
        { opacity: 0, y: 8, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.22,
          ease: 'back.out(1.6)',
          overwrite: 'auto',
        },
      );
    }
  }, [impactTick, stage, reducedMotion]);

  // Entrance GSAP animation for Coronation Card
  useEffect(() => {
    if (stage !== 'crowned' || hiddenByUser) return;
    const el = cardRef.current;
    if (!el) return;

    if (reducedMotion) {
      gsap.set(el, { opacity: 1, y: 0, scale: 1 });
      return;
    }

    const anim = gsap.fromTo(
      el,
      { opacity: 0, y: 26, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.62, ease: 'expo.out' },
    );

    return () => {
      anim.kill();
    };
  }, [stage, hiddenByUser, drawResult?.drawHash, reducedMotion]);

  if (stage !== 'roulette' && stage !== 'crowned') {
    return null;
  }

  // ============================================================================
  // PHASE A: 1v1 CRYO-CLASH GAUNTLET ARENA HUD
  // Center viewport stays 100% unobstructed for watching the real-photo 3D balls smash!
  // ============================================================================
  if (stage === 'roulette') {
    const totalMembers = drawResult?.totalMembers ?? 25;
    const isAligning = !currentRound || battlePhase === 'align';
    const isClashMoment = Boolean(currentRound && battlePhase === 'clash');
    const isFinalClash = Boolean(currentRound?.isFinal);

    const survivorsLeft = isAligning
      ? totalMembers
      : isClashMoment
        ? currentRound!.remainingAfter
        : currentRound!.remainingAfter + 1;

    const progressPct =
      totalMembers <= 1
        ? 100
        : Math.min(
            100,
            Math.max(
              4,
              Math.round(((totalMembers - survivorsLeft) / Math.max(1, totalMembers - 1)) * 100),
            ),
          );

    const leftEliminated = isClashMoment && currentRound?.survivingSide === 'right';
    const rightEliminated = isClashMoment && currentRound?.survivingSide === 'left';
    const leftSurvived = isClashMoment && currentRound?.survivingSide === 'left';
    const rightSurvived = isClashMoment && currentRound?.survivingSide === 'right';

    const prevRound =
      currentRound && currentRound.roundIndex > 0
        ? (drawResult?.battleRounds?.[currentRound.roundIndex - 1] ?? null)
        : null;

    let leftStreak = 0;
    let rightStreak = 0;
    if (currentRound) {
      if (isClashMoment) {
        if (currentRound.survivingSide === 'left') {
          leftStreak = currentRound.survivorStreak;
        } else {
          rightStreak = currentRound.survivorStreak;
        }
      } else if (prevRound) {
        const defendingSide = currentRound.incomingSide === 'right' ? 'left' : 'right';
        if (defendingSide === 'left') {
          leftStreak = prevRound.survivorStreak;
        } else {
          rightStreak = prevRound.survivorStreak;
        }
      }
    }

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
        {/* TOP COMPACT REAL-AVATAR VS STRIP */}
        <div
          className="flex flex-col items-center px-3 sm:px-6"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 60px)' }}
        >
          {/* Round / Mode Pill */}
          {isFinalClash ? (
            <div className="animate-cryo-alert inline-flex items-center gap-1.5 rounded-full border border-[#FF1A35] bg-[#1F060E]/92 px-3.5 py-1 shadow-[0_0_28px_rgba(255,26,53,0.5)] backdrop-blur-md">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#FF1A35]" aria-hidden="true" />
              <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#F2F8FF]">
                {t.winner.finalClashBadge}
              </span>
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
            </div>
          ) : isAligning ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#22ECFF]/45 bg-[#080C16]/88 px-3.5 py-1 backdrop-blur-md">
              <Swords className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
              <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
                {t.winner.alignEyebrow}
              </span>
              <span className="font-mono-keep ml-1 rounded bg-[#FF1A35]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#F2F8FF]">
                {totalMembers}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#22ECFF]/35 bg-[#080C16]/86 px-3 py-0.5 backdrop-blur-md">
              <Swords className="h-3 w-3 shrink-0 text-[#22ECFF]" aria-hidden="true" />
              <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
                {t.winner.roundPrefix} #{currentRound!.roundIndex + 1} /{' '}
                {currentRound!.totalRounds}
              </span>
            </div>
          )}

          {/* Alignment Subtitle OR Active Sticky-Side Real-Avatar VS Bar */}
          {isAligning ? (
            <p className="mt-1.5 rounded-full bg-[#04060D]/75 px-3 py-0.5 text-center text-[11.5px] sm:text-[12px] font-medium text-[#CBD5E1] backdrop-blur-sm">
              {t.winner.alignSub}
            </p>
          ) : (
            <div
              ref={vsBarRef}
              className={`mt-1.5 grid w-full max-w-[460px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2 rounded-2xl border bg-[#070B15]/88 px-2.5 sm:px-3 py-1.5 backdrop-blur-xl transition-colors ${
                isFinalClash
                  ? 'border-[#FF1A35]/85 shadow-[0_0_34px_rgba(255,26,53,0.34)]'
                  : 'border-[#22ECFF]/35 shadow-[0_10px_30px_rgba(0,0,0,0.72)]'
              }`}
            >
              {/* LEFT FIGHTER (Synced 1-to-1 with 3D Left Duel Ball) */}
              <div className="flex min-w-0 items-center gap-1.5">
                <img
                  src={`${base}${currentRound!.leftFighter.avatarPath}`}
                  alt={currentRound!.leftFighter.shortLabel}
                  width={28}
                  height={28}
                  className={`h-7 w-7 shrink-0 rounded-full object-cover transition-all ${
                    leftEliminated
                      ? 'opacity-40 grayscale ring-1 ring-[#FF1A35]/50'
                      : leftSurvived
                        ? 'ring-2 ring-[#22ECFF] shadow-[0_0_12px_#22ECFF]'
                        : currentRound!.incomingSide === 'left'
                          ? 'ring-1 ring-[#FF1A35]/80'
                          : 'ring-1 ring-[#22ECFF]/80'
                  }`}
                />
                <span
                  className={`truncate text-[11.5px] sm:text-[13.5px] font-bold transition-all ${
                    leftEliminated
                      ? 'text-[#94A3B8]/55 line-through'
                      : leftSurvived
                        ? 'text-[#22ECFF] drop-shadow-[0_0_10px_rgba(34,236,255,0.65)]'
                        : 'text-[#F2F8FF]'
                  }`}
                >
                  {currentRound!.leftFighter.shortLabel}
                </span>
                {leftStreak >= 2 && !leftEliminated && (
                  <span
                    className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#FF1A35]/60 bg-[#FF1A35]/20 px-1 py-0.5 font-mono-keep text-[10px] font-bold leading-none text-[#FF7A8A]"
                    title={`${leftStreak} win streak`}
                  >
                    <Flame className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                    <span>{leftStreak}×</span>
                  </span>
                )}
              </div>

              {/* Center Cyber VS Emblem */}
              <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[#FF1A35]/55 bg-gradient-to-r from-[#FF1A35]/22 via-[#0A101F] to-[#22ECFF]/22 px-2 py-0.5">
                <Zap className="h-3 w-3 text-[#FF1A35]" aria-hidden="true" />
                <span className="brand-latin font-display text-[11px] font-bold tracking-[0.12em] text-[#F2F8FF]">
                  VS
                </span>
                <Zap className="h-3 w-3 text-[#22ECFF]" aria-hidden="true" />
              </div>

              {/* RIGHT FIGHTER (Synced 1-to-1 with 3D Right Duel Ball) */}
              <div className="flex min-w-0 items-center justify-end gap-1.5">
                {rightStreak >= 2 && !rightEliminated && (
                  <span
                    className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#FF1A35]/60 bg-[#FF1A35]/20 px-1 py-0.5 font-mono-keep text-[10px] font-bold leading-none text-[#FF7A8A]"
                    title={`${rightStreak} win streak`}
                  >
                    <Flame className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                    <span>{rightStreak}×</span>
                  </span>
                )}
                <span
                  className={`truncate text-right text-[11.5px] sm:text-[13.5px] font-bold transition-all ${
                    rightEliminated
                      ? 'text-[#94A3B8]/55 line-through'
                      : rightSurvived
                        ? 'text-[#22ECFF] drop-shadow-[0_0_10px_rgba(34,236,255,0.65)]'
                        : 'text-[#F2F8FF]'
                  }`}
                >
                  {currentRound!.rightFighter.shortLabel}
                </span>
                <img
                  src={`${base}${currentRound!.rightFighter.avatarPath}`}
                  alt={currentRound!.rightFighter.shortLabel}
                  width={28}
                  height={28}
                  className={`h-7 w-7 shrink-0 rounded-full object-cover transition-all ${
                    rightEliminated
                      ? 'opacity-40 grayscale ring-1 ring-[#FF1A35]/50'
                      : rightSurvived
                        ? 'ring-2 ring-[#22ECFF] shadow-[0_0_12px_#22ECFF]'
                        : currentRound!.incomingSide === 'right'
                          ? 'ring-1 ring-[#FF1A35]/80'
                          : 'ring-1 ring-[#22ECFF]/80'
                  }`}
                />
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM COMPACT SURVIVORS COUNTER & SHATTER FLASH */}
        <div
          className="flex flex-col items-center px-3 sm:px-6"
          style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom, 0.85rem))' }}
        >
          {isClashMoment && currentRound && (
            <div
              ref={elimFlashRef}
              role="status"
              aria-live="polite"
              className="mb-2 flex max-w-[440px] flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 rounded-xl border border-[#22ECFF]/35 bg-[#080C16]/92 px-3 py-1.5 text-center text-[11px] sm:text-[12px] font-semibold shadow-xl backdrop-blur-xl"
            >
              <span className="inline-flex items-center gap-1 text-[#FF5B6E]">
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-bold">{currentRound.eliminated.shortLabel}</span>
                <span>{t.winner.eliminated}</span>
              </span>
              <span aria-hidden="true" className="text-white/30">
                —
              </span>
              <span className="inline-flex items-center gap-1 text-[#22ECFF]">
                <span className="font-bold">{currentRound.survivor.shortLabel}</span>
                <span>
                  {currentRound.isFinal ? t.winner.lastStandingFlash : t.winner.advances}
                </span>
              </span>
            </div>
          )}

          {/* X / 25 Survivors Pill + Cyan-to-Crimson Progress Rail */}
          <div className="relative w-full max-w-[300px] overflow-hidden rounded-full border border-[#22ECFF]/35 bg-[#080C16]/90 px-4 py-2 text-center shadow-[0_10px_32px_rgba(0,0,0,0.75)] backdrop-blur-xl">
            <div className="flex items-center justify-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
              <span className="font-mono-keep text-[13px] font-bold text-[#22ECFF] tabular-nums-strict">
                {survivorsLeft} / {totalMembers}
              </span>
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#F2F8FF]">
                {t.winner.survivorsLeft}
              </span>
            </div>

            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#22ECFF] via-[#7C3AED] to-[#FF1A35] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // PHASE B: CROWNED — WINNER'S CHOICE CORONATION CARD (12M PREMIUM OR NFT!)
  // ============================================================================
  if (hiddenByUser || !drawResult) {
    return null;
  }

  const winner = drawResult.winner;
  const clashesSurvived = (drawResult.battleRounds ?? []).filter(
    (r) => r.survivor.id === winner.id,
  ).length;

  const clashBadgeText =
    clashesSurvived > 1
      ? `${t.winner.lastSurvivorBadge} · ${t.winner.survivedTemplate.replace('{n}', String(clashesSurvived))}`
      : clashesSurvived === 1
        ? `${t.winner.lastSurvivorBadge} · ${t.winner.survivedSingle}`
        : t.winner.soleSurvivor;

  const copyText = async (text: string, which: 'proof' | 'hash') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'proof') {
        setCopiedProof(true);
        window.setTimeout(() => setCopiedProof(false), 2200);
      } else {
        setCopiedHash(true);
        window.setTimeout(() => setCopiedHash(false), 2200);
      }
    } catch {
      // ignore clipboard restriction
    }
  };

  const selectedPrizeLabel =
    selectedPrize === 'premium_12m'
      ? '12 Months Telegram Premium'
      : 'Telegram Collectible NFT';

  const proofSummaryText = [
    `${SQUAD_BRAND_NAME} — Midnight Giveaway`,
    `Official Winner: ${winner.displayName} (${winner.username ?? 'Private Account in Super FROZEN TEAM'})`,
    `Battle Result: Last Survivor (Survived ${clashesSurvived} 1v1 Cryo Clashes)`,
    `Selected Prize Choice: ${selectedPrizeLabel}`,
    `Squad Pool: ${drawResult.totalMembers} Locked Operatives`,
    `Draw Timestamp (MMT): ${formatMmtDrawStamp(drawResult.drawnAtMs)} MMT`,
    `SHA-256 Draw Hash: ${drawResult.drawHash}`,
  ].join('\n');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.winner.officialWinner}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#04060D]/68 p-3 sm:p-6 backdrop-blur-sm cryo-scroll"
    >
      <div
        ref={cardRef}
        className="relative my-auto w-full max-w-[460px] overflow-hidden rounded-3xl border border-[#22ECFF]/50 bg-[#070B14]/95 p-4 sm:p-6 shadow-[0_0_75px_rgba(34,236,255,0.2),0_0_55px_rgba(255,26,53,0.18),0_24px_64px_rgba(0,0,0,0.88)] backdrop-blur-2xl"
      >
        {/* Top Cryo-Cyan & Breach-Crimson Dual Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-36"
          style={{
            background:
              'radial-gradient(ellipse at 35% 0%, rgba(34, 236, 255, 0.22) 0%, transparent 62%), radial-gradient(ellipse at 70% 0%, rgba(255, 26, 53, 0.22) 0%, transparent 65%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FF1A35] via-[#22ECFF] to-[#FF1A35]"
        />

        {/* Simulation Notice */}
        {isSimulationMode && (
          <div className="relative mb-3 rounded-xl border border-[#FF1A35]/50 bg-[#FF1A35]/14 px-3 py-1.5 text-center text-[11px] font-semibold text-[#FF8A98]">
            {t.winner.simulationNotice}
          </div>
        )}

        {/* Squad Crest Header with Inline Looping Animated Emoji */}
        <div className="relative flex items-center justify-center gap-1.5">
          <img
            src={`${base}assets/super-frozen-emoji.webp`}
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
            className="h-[22px] w-[22px] object-contain"
          />
          <span className="brand-latin font-display text-[12px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
            {SQUAD_BRAND_NAME}
          </span>
          <img
            src={`${base}assets/super-frozen-emoji.webp`}
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
            className="h-[22px] w-[22px] object-contain"
          />
        </div>

        {/* Hero Winner Profile Photo + Live Animated Super FROZEN Sticker Crest */}
        <div className="relative mt-3 flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center gap-3">
            {/* Winner's Real Telegram Profile Photo */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-full opacity-75 blur-md"
                style={{
                  background:
                    'conic-gradient(from 0deg, #22ECFF, #FF1A35, #22ECFF)',
                }}
              />
              <img
                src={`${base}${winner.avatarPath}`}
                alt={winner.shortLabel}
                width={92}
                height={92}
                className="relative h-[88px] w-[88px] sm:h-[96px] sm:w-[96px] rounded-full object-cover ring-2 ring-[#22ECFF] shadow-[0_0_28px_rgba(34,236,255,0.45)]"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#070B14] bg-gradient-to-br from-[#FF1A35] to-[#C80820] text-white shadow-[0_0_12px_rgba(255,26,53,0.65)]"
              >
                <Crown className="h-3.5 w-3.5" />
              </span>
            </div>

            {/* Live Animated Transparent Super FROZEN Sticker WebP */}
            <img
              src={`${base}assets/super-frozen-sticker.webp`}
              alt="Super FROZEN Crest"
              width={86}
              height={86}
              className="animate-frost-float h-[78px] w-[78px] sm:h-[88px] sm:w-[88px] shrink-0 object-contain drop-shadow-[0_0_20px_rgba(255,26,53,0.45)]"
            />
          </div>

          {/* Last Survivor Badge */}
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#FF1A35]/60 bg-[#FF1A35]/16 px-3 py-1 text-[10.5px] sm:text-[11px] font-bold tracking-[0.08em] uppercase text-[#F2F8FF]">
            <Swords className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
            <span>{clashBadgeText}</span>
          </div>

          <p className="mt-1.5 text-[10.5px] font-bold tracking-[0.18em] uppercase text-[#94A3B8]">
            {t.winner.officialWinner}
          </p>

          {/* Winner Identity Plate */}
          <div className="mt-2 w-full rounded-2xl border border-[#22ECFF]/35 bg-[#04060D]/88 px-4 py-2.5 shadow-inner">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <h2 className="break-words text-[1.4rem] sm:text-[1.75rem] font-bold leading-tight text-[#F2F8FF] drop-shadow-[0_0_18px_rgba(34,236,255,0.4)]">
                {winner.displayName}
              </h2>
              {winner.role && (
                <span className="rounded-md border border-[#FF1A35]/50 bg-[#FF1A35]/18 px-2 py-0.5 text-[10.5px] font-bold text-[#FF8A98]">
                  {winner.role}
                </span>
              )}
            </div>

            {winner.username ? (
              <p className="font-mono-keep mt-0.5 text-[13px] font-semibold text-[#22ECFF]">
                {winner.username}
              </p>
            ) : (
              <p className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-[#94A3B8]">
                <Lock className="h-3 w-3 shrink-0 text-[#22ECFF]" aria-hidden="true" />
                <span>{t.winner.privateMemberNote}</span>
              </p>
            )}
          </div>
        </div>

        {/* STAR FEATURE: INTERACTIVE WINNER'S CHOICE PRIZE SELECTOR (12M PREMIUM OR NFT!) */}
        <div className="mt-3.5">
          <p className="mb-2 text-center text-[10px] sm:text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
            {t.winner.prizeHeading}
          </p>

          <div className="grid grid-cols-2 gap-2">
            {/* Option 1: 12 Months Telegram Premium */}
            <button
              type="button"
              aria-pressed={selectedPrize === 'premium_12m'}
              onClick={() => {
                soundEngine.playCryoChime();
                onSelectPrize('premium_12m');
              }}
              className={`relative flex min-h-[86px] flex-col items-start justify-between rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${
                selectedPrize === 'premium_12m'
                  ? 'border-[#22ECFF] bg-[#22ECFF]/14 shadow-[0_0_24px_rgba(34,236,255,0.28)]'
                  : 'border-white/12 bg-[#0B1120]/85 hover:border-[#22ECFF]/45'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                    selectedPrize === 'premium_12m'
                      ? 'border-[#22ECFF]/70 bg-[#22ECFF]/20 text-[#22ECFF]'
                      : 'border-white/12 bg-white/5 text-[#94A3B8]'
                  }`}
                >
                  <Crown className="h-4 w-4" aria-hidden="true" />
                </span>
                {selectedPrize === 'premium_12m' && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#22ECFF] px-1.5 py-0.5 text-[9px] font-bold text-[#04060D]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                    <span>{t.winner.selectedTag}</span>
                  </span>
                )}
              </div>
              <div className="mt-2">
                <p className="text-[12px] sm:text-[12.5px] font-bold leading-snug text-[#F2F8FF]">
                  {t.winner.prizePremiumTitle}
                </p>
                <p className="mt-0.5 text-[10px] text-[#94A3B8]">
                  {t.winner.prizePremiumSub}
                </p>
              </div>
            </button>

            {/* Option 2: Telegram Collectible NFT */}
            <button
              type="button"
              aria-pressed={selectedPrize === 'telegram_nft'}
              onClick={() => {
                soundEngine.playCryoChime();
                onSelectPrize('telegram_nft');
              }}
              className={`relative flex min-h-[86px] flex-col items-start justify-between rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${
                selectedPrize === 'telegram_nft'
                  ? 'border-[#FF1A35] bg-[#FF1A35]/16 shadow-[0_0_24px_rgba(255,26,53,0.32)]'
                  : 'border-white/12 bg-[#0B1120]/85 hover:border-[#FF1A35]/50'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                    selectedPrize === 'telegram_nft'
                      ? 'border-[#FF1A35]/75 bg-[#FF1A35]/25 text-[#FF7A8A]'
                      : 'border-white/12 bg-white/5 text-[#94A3B8]'
                  }`}
                >
                  <Gem className="h-4 w-4" aria-hidden="true" />
                </span>
                {selectedPrize === 'telegram_nft' && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FF1A35] px-1.5 py-0.5 text-[9px] font-bold text-white">
                    <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                    <span>{t.winner.selectedTag}</span>
                  </span>
                )}
              </div>
              <div className="mt-2">
                <p className="text-[12px] sm:text-[12.5px] font-bold leading-snug text-[#F2F8FF]">
                  {t.winner.prizeNftTitle}
                </p>
                <p className="mt-0.5 text-[10px] text-[#94A3B8]">{t.winner.prizeNftSub}</p>
              </div>
            </button>
          </div>
        </div>

        {/* Verifiable SHA-256 Proof Grid */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/10 bg-[#0B1120]/90 px-3 py-1.5">
            <p className="text-[9.5px] font-semibold uppercase text-[#94A3B8]">
              {t.winner.totalOperatives}
            </p>
            <p className="font-mono-keep mt-0.5 text-[14px] font-bold text-[#F2F8FF] tabular-nums-strict">
              {drawResult.totalMembers}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B1120]/90 px-3 py-1.5">
            <p className="text-[9.5px] font-semibold uppercase text-[#94A3B8]">
              {t.winner.drawTime}
            </p>
            <p className="font-mono-keep mt-0.5 text-[12.5px] sm:text-[13.5px] font-bold text-[#F2F8FF] tabular-nums-strict">
              {formatMmtDrawStamp(drawResult.drawnAtMs)}
            </p>
          </div>
        </div>

        {/* Draw Hash Strip */}
        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[#22ECFF]/22 bg-[#0B1120]/90 px-3 py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[9.5px] font-semibold uppercase text-[#94A3B8]">
              <ShieldCheck className="h-3 w-3 text-[#22ECFF]" aria-hidden="true" />
              <span>{t.winner.drawHash}</span>
            </div>
            <p className="font-mono-keep mt-0.5 truncate text-[12px] font-semibold text-[#22ECFF]">
              {drawResult.drawHash.slice(0, 16)}…
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyText(drawResult.drawHash, 'hash')}
            className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 text-[11px] font-semibold text-[#F2F8FF] hover:border-[#22ECFF]/50 hover:text-[#22ECFF] cursor-pointer"
          >
            {copiedHash ? (
              <Check className="h-3.5 w-3.5 text-[#22ECFF]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedHash ? t.fairness.copied : t.fairness.copyHash}</span>
          </button>
        </div>

        {/* Direct Telegram CTA (when winner has public @username) */}
        {winner.telegramUrl && (
          <a
            href={winner.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cryo-cyan-btn mt-3.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-bold cursor-pointer"
          >
            <span className="truncate">
              {t.winner.openTelegram} t.me/{winner.username?.replace(/^@/, '')}
            </span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        )}

        {/* Secondary Action Row */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => copyText(proofSummaryText, 'proof')}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-[#0D1424] px-3 text-[12px] font-semibold text-[#F2F8FF] transition-colors hover:border-[#22ECFF]/45 hover:text-[#22ECFF] cursor-pointer"
          >
            {copiedProof ? (
              <Check className="h-4 w-4 text-[#22ECFF] shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">
              {copiedProof ? t.winner.proofCopied : t.winner.copyProof}
            </span>
          </button>

          <button
            type="button"
            onClick={onReplayBattle}
            className="cryo-crimson-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-[12px] font-bold cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.winner.replayBattle}</span>
          </button>
        </div>

        {/* Explore 3D Arena / Return to Live */}
        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onDismissTo3D}
            className="flex min-h-[44px] items-center gap-1.5 px-3 text-[12px] font-medium text-[#94A3B8] hover:text-[#F2F8FF] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.winner.explore3d}</span>
          </button>

          {isSimulationMode && onExitSimulation && (
            <button
              type="button"
              onClick={onExitSimulation}
              className="flex min-h-[44px] items-center gap-1.5 px-3 text-[12px] font-semibold text-[#22ECFF] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.winner.returnToLive}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
