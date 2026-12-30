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
import { TRANSLATIONS, formatSquadCopy } from '../i18n/translations';
import { soundEngine } from '../lib/soundEngine';

export interface WinnerOverlayProps {
  lang: Language;
  stage: CountdownStage;
  squadCount: number;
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
  squadCount,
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

  // Kinetic impact pulse on top VS bar + shatter flash when 3D photo balls smash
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

  // Entrance GSAP animation for 4-Winner Coronation Card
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
  // PHASE A: STICKY-SIDE 1v1 CRYO-CLASH GAUNTLET ARENA HUD (N -> Top 4)
  // Center viewport stays 100% open to watch the 3D real-photo balls smash!
  // ============================================================================
  if (stage === 'roulette') {
    const totalMembers = drawResult?.totalMembers ?? squadCount;
    const winnerCount = drawResult?.winnerCount ?? 4;
    const isAligning = !currentRound || battlePhase === 'align';
    const isClashMoment = Boolean(currentRound && battlePhase === 'clash');
    const isFinalClash = Boolean(currentRound?.isFinal);

    const survivorsLeft = isAligning
      ? totalMembers
      : isClashMoment
        ? currentRound!.remainingAfter
        : currentRound!.remainingAfter + 1;

    const totalEliminations = Math.max(1, totalMembers - winnerCount);
    const eliminatedSoFar = Math.max(0, totalMembers - survivorsLeft);
    const progressPct = Math.min(100, Math.max(4, Math.round((eliminatedSoFar / totalEliminations) * 100)));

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
          {/* Round / Final Cut Pill */}
          {isFinalClash ? (
            <div className="animate-cryo-alert inline-flex items-center gap-1.5 rounded-full border border-[#FF1A35] bg-[#1F060E]/92 px-3.5 py-1 shadow-[0_0_28px_rgba(255,26,53,0.5)] backdrop-blur-md">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#FF1A35]" aria-hidden="true" />
              <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#F2F8FF]">
                {t.winner.finalClashBadge}
              </span>
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
            </div>
          ) : isAligning ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#22ECFF]/45 bg-[#080C16]/88 px-3.5 py-1 backdrop-blur-md">
              <Swords className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
              <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
                {formatSquadCopy(t.winner.alignEyebrow, lang, totalMembers, winnerCount)}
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
              {formatSquadCopy(t.winner.alignSub, lang, totalMembers, winnerCount)}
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
              {/* LEFT FIGHTER */}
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

              {/* RIGHT FIGHTER */}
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

          {/* X / 25 LEFT · TOP 4 WIN Pill + Cyan-to-Crimson Progress Rail */}
          <div className="relative w-full max-w-[330px] overflow-hidden rounded-full border border-[#22ECFF]/35 bg-[#080C16]/90 px-4 py-2 text-center shadow-[0_10px_32px_rgba(0,0,0,0.75)] backdrop-blur-xl">
            <div className="flex items-center justify-center gap-1.5 text-[11px] sm:text-[11.5px] font-bold">
              <Users className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
              <span className="font-mono-keep text-[12.5px] font-bold text-[#22ECFF] tabular-nums-strict">
                {survivorsLeft} / {totalMembers}
              </span>
              <span className="uppercase text-[#F2F8FF]">{t.winner.survivorsLeftPrefix}</span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="uppercase text-[#FF7A8A]">{t.winner.topWinSuffix}</span>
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
  // PHASE B: CROWNED — 4-WINNER QUAD CORONATION CARD (3M PREMIUM OR NFT EACH!)
  // ============================================================================
  if (hiddenByUser || !drawResult) {
    return null;
  }

  const winners =
    drawResult.winners && drawResult.winners.length > 0
      ? drawResult.winners
      : [drawResult.winner];

  const copyText = async (text: string, which: 'proof' | 'hash') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'proof') {
        setCopiedProof(true);
        window.setTimeout(() => setCopiedProof(false), 2400);
      } else {
        setCopiedHash(true);
        window.setTimeout(() => setCopiedHash(false), 2200);
      }
    } catch {
      // ignore clipboard restrictions
    }
  };

  const proofSummaryText = [
    `${SQUAD_BRAND_NAME} — Official Midnight Giveaway (Top ${winners.length} Winners)`,
    `Prize: Each winner chooses 3 Months Telegram Premium OR Telegram Collectible NFT`,
    '',
    ...winners.map((w, idx) => {
      const contact = w.telegramUrl
        ? `${w.username} (${w.telegramUrl})`
        : w.username ?? 'Private Account — Super FROZEN TEAM';
      const roleStr = w.role ? ` [${w.role}]` : '';
      return `#${idx + 1} ${w.displayName}${roleStr} — ${contact}`;
    }),
    '',
    `Squad Pool: ${drawResult.totalMembers} Locked Operatives`,
    `Draw Timestamp (MMT): ${formatMmtDrawStamp(drawResult.drawnAtMs)} MMT`,
    `SHA-256 Draw Hash: ${drawResult.drawHash}`,
  ].join('\n');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.winner.officialWinner}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#04060D]/70 p-2.5 sm:p-6 backdrop-blur-sm cryo-scroll"
    >
      <div
        ref={cardRef}
        className="relative my-auto w-full max-w-[490px] overflow-hidden rounded-3xl border border-[#22ECFF]/50 bg-[#070B14]/95 p-4 sm:p-5 shadow-[0_0_75px_rgba(34,236,255,0.2),0_0_55px_rgba(255,26,53,0.2),0_24px_64px_rgba(0,0,0,0.88)] backdrop-blur-2xl"
      >
        {/* Top Cryo-Cyan & Breach-Crimson Dual Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32"
          style={{
            background:
              'radial-gradient(ellipse at 32% 0%, rgba(34, 236, 255, 0.22) 0%, transparent 62%), radial-gradient(ellipse at 72% 0%, rgba(255, 26, 53, 0.22) 0%, transparent 65%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FF1A35] via-[#22ECFF] to-[#FF1A35]"
        />

        {/* Simulation Notice */}
        {isSimulationMode && (
          <div className="relative mb-2.5 rounded-xl border border-[#FF1A35]/50 bg-[#FF1A35]/14 px-3 py-1.5 text-center text-[11px] font-semibold text-[#FF8A98]">
            {t.winner.simulationNotice}
          </div>
        )}

        {/* Header Row: Animated Super FROZEN Sticker + Top 4 Crowned Title */}
        <div className="relative flex items-center justify-center gap-3">
          <img
            src={`${base}assets/super-frozen-sticker.webp`}
            alt="Super FROZEN Crest"
            width={64}
            height={64}
            className="animate-frost-float h-[56px] w-[56px] sm:h-[66px] sm:w-[66px] shrink-0 object-contain drop-shadow-[0_0_18px_rgba(255,26,53,0.48)]"
          />

          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1.5">
              <span className="brand-latin font-display truncate text-[12px] sm:text-[13px] font-bold tracking-[0.12em] uppercase text-[#22ECFF]">
                {SQUAD_BRAND_NAME}
              </span>
              <img
                src={`${base}assets/super-frozen-emoji.webp`}
                alt=""
                aria-hidden="true"
                width={18}
                height={18}
                className="h-[18px] w-[18px] shrink-0 object-contain"
              />
            </div>

            <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#FF1A35]/60 bg-[#FF1A35]/18 px-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold tracking-[0.06em] uppercase text-[#F2F8FF]">
              <Crown className="h-3 w-3 shrink-0 text-[#22ECFF]" aria-hidden="true" />
              <span>{t.winner.top4CrownedBadge}</span>
            </div>
          </div>
        </div>

        {/* 2×2 WINNER QUAD GRID — ALL 4 SURVIVING TEAMMATES WITH REAL TELEGRAM PHOTOS */}
        <div className="relative mt-3 grid grid-cols-2 gap-2">
          {winners.map((w, idx) => (
            <div
              key={w.id}
              className="relative flex flex-col items-center rounded-2xl border border-[#22ECFF]/32 bg-[#04060D]/88 p-2.5 text-center shadow-inner"
            >
              {/* Rank Corner Tag */}
              <span className="font-mono-keep absolute left-2 top-2 rounded border border-[#FF1A35]/45 bg-[#FF1A35]/16 px-1.5 py-0.5 text-[9.5px] font-bold leading-none text-[#FF8A98]">
                #{idx + 1}
              </span>

              {/* Real Circular Telegram Photo + Halo */}
              <div className="relative mt-0.5">
                <div
                  aria-hidden="true"
                  className="absolute -inset-1 rounded-full opacity-65 blur-[5px]"
                  style={{
                    background:
                      'conic-gradient(from 0deg, #22ECFF, #FF1A35, #22ECFF)',
                  }}
                />
                <img
                  src={`${base}${w.avatarPath}`}
                  alt={w.shortLabel}
                  width={56}
                  height={56}
                  className="relative h-[52px] w-[52px] sm:h-[58px] sm:w-[58px] rounded-full object-cover ring-2 ring-[#22ECFF]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#04060D] bg-[#FF1A35] text-white"
                >
                  <Crown className="h-2.5 w-2.5" />
                </span>
              </div>

              {/* Name & Optional Role */}
              <p className="mt-1.5 w-full truncate text-[12.5px] sm:text-[13.5px] font-bold leading-tight text-[#F2F8FF]">
                {w.displayName}
              </p>

              {w.role && (
                <span className="mt-0.5 max-w-full truncate rounded border border-white/12 bg-[#0B1120] px-1.5 py-0.5 text-[9.5px] font-semibold leading-none text-[#CBD5E1]">
                  {w.role}
                </span>
              )}

              {/* 1-Tap t.me/ Link OR Private Account Tag */}
              {w.telegramUrl ? (
                <a
                  href={w.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex min-h-[28px] max-w-full items-center gap-1 rounded-lg border border-[#22ECFF]/35 bg-[#22ECFF]/10 px-2 text-[10.5px] font-mono-keep font-semibold text-[#22ECFF] hover:bg-[#22ECFF]/22 hover:text-white cursor-pointer"
                >
                  <span className="truncate">{w.username}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <span className="mt-1.5 inline-flex min-h-[28px] items-center gap-1 text-[10.5px] text-[#94A3B8]">
                  <Lock className="h-2.5 w-2.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
                  <span>{t.winner.privateShort}</span>
                </span>
              )}
            </div>
          ))}
        </div>

        {/* EACH WINNER CHOOSES — 3M TELEGRAM PREMIUM OR TELEGRAM COLLECTIBLE NFT */}
        <div className="mt-3">
          <p className="mb-1.5 text-center text-[10px] font-bold tracking-[0.12em] uppercase text-[#22ECFF]">
            {t.winner.prizeHeading}
          </p>

          <div className="grid grid-cols-2 gap-2">
            {/* Choice 1: 3 Months Telegram Premium */}
            <button
              type="button"
              aria-pressed={selectedPrize === 'premium_3m'}
              onClick={() => {
                soundEngine.playCryoChime();
                onSelectPrize('premium_3m');
              }}
              className={`relative flex min-h-[68px] items-center gap-2 rounded-xl border p-2.5 text-left transition-all duration-200 cursor-pointer ${
                selectedPrize === 'premium_3m'
                  ? 'border-[#22ECFF] bg-[#22ECFF]/14 shadow-[0_0_20px_rgba(34,236,255,0.24)]'
                  : 'border-white/12 bg-[#0B1120]/85 hover:border-[#22ECFF]/45'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  selectedPrize === 'premium_3m'
                    ? 'border-[#22ECFF]/70 bg-[#22ECFF]/20 text-[#22ECFF]'
                    : 'border-white/12 bg-white/5 text-[#94A3B8]'
                }`}
              >
                <Crown className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] sm:text-[12px] font-bold leading-tight text-[#F2F8FF]">
                  {t.winner.prizePremiumTitle}
                </p>
                <p className="mt-0.5 text-[9.5px] text-[#94A3B8]">
                  {t.winner.prizePremiumSub}
                </p>
              </div>
            </button>

            {/* Choice 2: Telegram Collectible NFT */}
            <button
              type="button"
              aria-pressed={selectedPrize === 'telegram_nft'}
              onClick={() => {
                soundEngine.playCryoChime();
                onSelectPrize('telegram_nft');
              }}
              className={`relative flex min-h-[68px] items-center gap-2 rounded-xl border p-2.5 text-left transition-all duration-200 cursor-pointer ${
                selectedPrize === 'telegram_nft'
                  ? 'border-[#FF1A35] bg-[#FF1A35]/16 shadow-[0_0_20px_rgba(255,26,53,0.28)]'
                  : 'border-white/12 bg-[#0B1120]/85 hover:border-[#FF1A35]/50'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  selectedPrize === 'telegram_nft'
                    ? 'border-[#FF1A35]/75 bg-[#FF1A35]/25 text-[#FF7A8A]'
                    : 'border-white/12 bg-white/5 text-[#94A3B8]'
                }`}
              >
                <Gem className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] sm:text-[12px] font-bold leading-tight text-[#F2F8FF]">
                  {t.winner.prizeNftTitle}
                </p>
                <p className="mt-0.5 text-[9.5px] text-[#94A3B8]">{t.winner.prizeNftSub}</p>
              </div>
            </button>
          </div>
        </div>

        {/* Compact SHA-256 Verification Hash + Metadata Strip */}
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#22ECFF]/22 bg-[#0B1120]/90 px-3 py-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] font-semibold uppercase text-[#94A3B8]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-[#22ECFF]" aria-hidden="true" />
                <span>{t.winner.drawHash}</span>
              </span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="font-mono-keep text-[#CBD5E1]">
                {formatMmtDrawStamp(drawResult.drawnAtMs)} MMT
              </span>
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

        {/* Primary Action: Copy All 4 Winners Proof */}
        <button
          type="button"
          onClick={() => copyText(proofSummaryText, 'proof')}
          className="cryo-cyan-btn mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] sm:text-[14px] font-bold cursor-pointer"
        >
          {copiedProof ? (
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{copiedProof ? t.winner.proofCopied : t.winner.copyProof}</span>
        </button>

        {/* Secondary Actions: Replay 1v1 Battle + Explore 3D Arena */}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onReplayBattle}
            className="cryo-crimson-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-[12px] font-bold cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.winner.replayBattle}</span>
          </button>

          <button
            type="button"
            onClick={onDismissTo3D}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-[#0D1424] px-3 text-[12px] font-semibold text-[#F2F8FF] hover:border-[#22ECFF]/45 hover:text-[#22ECFF] cursor-pointer"
          >
            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.winner.explore3d}</span>
          </button>
        </div>

        {/* Return to Live Countdown when previewing */}
        {isSimulationMode && onExitSimulation && (
          <div className="mt-1.5 flex justify-center">
            <button
              type="button"
              onClick={onExitSimulation}
              className="flex min-h-[40px] items-center gap-1.5 px-3 text-[12px] font-semibold text-[#22ECFF] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.winner.returnToLive}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
