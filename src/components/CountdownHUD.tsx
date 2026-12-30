import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Flame, Radio, RotateCcw, ShieldAlert, Snowflake } from 'lucide-react';
import type { CountdownStage, Language } from '../types/giveaway';
import { TRANSLATIONS, formatSquadCopy } from '../i18n/translations';

export interface CountdownHUDProps {
  lang: Language;
  stage: CountdownStage;
  secondsRemaining: number;
  targetDrawAtMs: number;
  squadCount: number;
  isSimulationMode: boolean;
  onExitSimulation?: () => void;
  reducedMotion: boolean;
}

function formatMmtTarget(targetDrawAtMs: number): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Yangon',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return `${fmt.format(new Date(targetDrawAtMs))} MMT`;
  } catch {
    return 'DEC 31 · 12:00 AM MMT';
  }
}

export function CountdownHUD({
  lang,
  stage,
  secondsRemaining,
  targetDrawAtMs,
  squadCount,
  isSimulationMode,
  onExitSimulation,
  reducedMotion,
}: CountdownHUDProps) {
  const t = TRANSLATIONS[lang];
  const totalSec = Math.max(0, Math.ceil(secondsRemaining));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  const finalDigit = stage === 'final10' ? Math.max(1, Math.min(10, totalSec)) : 0;
  const burstWrapRef = useRef<HTMLDivElement | null>(null);
  const digitRef = useRef<HTMLDivElement | null>(null);
  const ringARef = useRef<HTMLDivElement | null>(null);
  const ringBRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);

  // Monumental GSAP shockwave burst on each second of 10..1
  useEffect(() => {
    if (stage !== 'final10' || finalDigit <= 0) return;

    const digitEl = digitRef.current;
    const ringA = ringARef.current;
    const ringB = ringBRef.current;
    const flash = flashRef.current;
    const wrap = burstWrapRef.current;

    if (!digitEl) return;

    if (reducedMotion) {
      gsap.set(digitEl, { scale: 1, opacity: 1 });
      return;
    }

    const tl = gsap.timeline();

    tl.fromTo(
      digitEl,
      { scale: 1.58, opacity: 0, filter: 'blur(8px)' },
      {
        scale: 1,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.34,
        ease: 'expo.out',
      },
      0,
    ).to(
      digitEl,
      {
        scale: 0.92,
        opacity: 0.88,
        duration: 0.56,
        ease: 'power2.in',
      },
      0.38,
    );

    if (ringA) {
      tl.fromTo(
        ringA,
        { scale: 0.45, opacity: 0.9 },
        { scale: 2.45, opacity: 0, duration: 0.85, ease: 'power3.out' },
        0,
      );
    }

    if (ringB) {
      tl.fromTo(
        ringB,
        { scale: 0.35, opacity: 0.72 },
        { scale: 1.9, opacity: 0, duration: 0.74, ease: 'power2.out' },
        0.08,
      );
    }

    if (flash) {
      tl.fromTo(
        flash,
        { opacity: 0.42 },
        { opacity: 0, duration: 0.44, ease: 'power2.out' },
        0,
      );
    }

    if (wrap) {
      const intensity = finalDigit <= 3 ? 6.5 : 3.8;
      tl.fromTo(
        wrap,
        { x: -intensity, y: intensity * 0.5 },
        {
          x: 0,
          y: 0,
          duration: 0.24,
          ease: 'elastic.out(1.4, 0.35)',
        },
        0,
      );
    }

    return () => {
      tl.kill();
    };
  }, [stage, finalDigit, reducedMotion]);

  // Hide completely during roulette (1v1 Cryo-Clash) & crowned so WinnerOverlay owns top framing
  if (stage === 'roulette' || stage === 'crowned') {
    return null;
  }

  const stageStyle = (() => {
    switch (stage) {
      case 'ignition':
        return {
          label: t.countdown.ignitionLabel,
          icon: Snowflake,
          borderClass:
            'border-[#22ECFF]/55 shadow-[0_0_28px_rgba(34,236,255,0.22),0_0_18px_rgba(255,26,53,0.18)]',
          digitClass: 'text-[#F2F8FF] drop-shadow-[0_0_18px_rgba(34,236,255,0.55)]',
          colonClass: 'text-[#FF1A35]',
          badgeClass: 'text-[#22ECFF]',
        };
      case 'hyperdrive':
        return {
          label: t.countdown.hyperdriveLabel,
          icon: ShieldAlert,
          borderClass: 'border-[#FF1A35]/80 animate-cryo-alert',
          digitClass: 'text-[#FFFFFF] drop-shadow-[0_0_24px_rgba(255,26,53,0.72)]',
          colonClass: 'text-[#FF1A35]',
          badgeClass: 'text-[#FF5B6E]',
        };
      case 'final10':
        return {
          label: t.countdown.finalSecondsLabel,
          icon: Flame,
          borderClass: 'border-[#FF1A35]/85 shadow-[0_0_32px_rgba(255,26,53,0.42)]',
          digitClass: 'text-[#FF1A35]',
          colonClass: 'text-[#22ECFF]',
          badgeClass: 'text-[#FF5B6E]',
        };
      default:
        return {
          label: `${t.countdown.liveDrawPrefix} · ${formatMmtTarget(targetDrawAtMs)}`,
          icon: Radio,
          borderClass: 'border-[#22ECFF]/26',
          digitClass: 'text-[#F2F8FF] drop-shadow-[0_0_16px_rgba(34,236,255,0.24)]',
          colonClass: 'text-[#22ECFF]/85',
          badgeClass: 'text-[#94A3B8]',
        };
    }
  })();

  const StatusIcon = stageStyle.icon;

  return (
    <>
      {/* Top-Center Cyber-Tactical Countdown HUD */}
      <div className="pointer-events-none relative z-10 flex w-full flex-col items-center px-3 pt-2 sm:pt-3">
        {/* Simulation Preview Banner */}
        {isSimulationMode && (
          <div className="pointer-events-auto mb-1.5 flex items-center gap-2 rounded-lg border border-[#FF1A35]/60 bg-[#1B070E]/92 px-3 py-1 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF1A35] shadow-[0_0_8px_#FF1A35]" />
            <span className="text-[11px] font-bold text-[#FF7A8A]">
              {t.countdown.previewModeBadge}
            </span>
            {onExitSimulation && (
              <button
                type="button"
                onClick={onExitSimulation}
                className="ml-1 inline-flex items-center gap-1 rounded border border-[#22ECFF]/35 bg-[#22ECFF]/12 px-2 py-0.5 text-[11px] font-semibold text-[#22ECFF] hover:bg-[#22ECFF]/22 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{t.countdown.exitPreview}</span>
              </button>
            )}
          </div>
        )}

        {/* Main Numeric Frame (pointer-events-none so 3D touch-orbit passes through!) */}
        <div
          className={`pointer-events-none relative rounded-xl bg-[#080C16]/78 px-4 py-2 sm:px-6 sm:py-2.5 backdrop-blur-xl transition-all duration-300 border ${stageStyle.borderClass}`}
        >
          {/* Cyber Crimson Tactical Corner Ticks */}
          <span
            aria-hidden="true"
            className="absolute -left-px -top-px h-2.5 w-2.5 border-l-2 border-t-2 border-[#FF1A35]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-px -top-px h-2.5 w-2.5 border-r-2 border-t-2 border-[#22ECFF]"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-[#22ECFF]"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-[#FF1A35]"
          />

          {/* Status Eyebrow */}
          <div className="flex items-center justify-center gap-1.5 text-center">
            <StatusIcon
              className={`h-3 w-3 shrink-0 ${
                stage === 'calm' ? 'text-[#22ECFF]' : stageStyle.badgeClass
              }`}
              aria-hidden="true"
            />
            <span
              className={`text-[10px] sm:text-[11px] font-bold tracking-[0.13em] uppercase ${
                stage === 'calm' ? 'text-[#CBD5E1]' : stageStyle.badgeClass
              }`}
            >
              {stageStyle.label}
            </span>
          </div>

          {/* Tabular HH : MM : SS Clock */}
          {stage !== 'final10' && (
            <div
              className="mt-0.5 flex items-baseline justify-center gap-1 sm:gap-2"
              role="timer"
              aria-live="off"
              aria-label={`${hh} hours ${mm} minutes ${ss} seconds`}
            >
              <div className="flex flex-col items-center">
                <span
                  className={`font-mono-keep font-mono text-[1.9rem] sm:text-[2.6rem] font-bold leading-none tabular-nums-strict ${stageStyle.digitClass}`}
                >
                  {hh}
                </span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase text-[#94A3B8]">
                  {t.countdown.hours}
                </span>
              </div>

              <span
                aria-hidden="true"
                className={`font-mono-keep font-mono text-[1.55rem] sm:text-[2.1rem] font-bold leading-none -translate-y-2.5 sm:-translate-y-3 ${stageStyle.colonClass}`}
              >
                :
              </span>

              <div className="flex flex-col items-center">
                <span
                  className={`font-mono-keep font-mono text-[1.9rem] sm:text-[2.6rem] font-bold leading-none tabular-nums-strict ${stageStyle.digitClass}`}
                >
                  {mm}
                </span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase text-[#94A3B8]">
                  {t.countdown.minutes}
                </span>
              </div>

              <span
                aria-hidden="true"
                className={`font-mono-keep font-mono text-[1.55rem] sm:text-[2.1rem] font-bold leading-none -translate-y-2.5 sm:-translate-y-3 ${stageStyle.colonClass}`}
              >
                :
              </span>

              <div className="flex flex-col items-center">
                <span
                  className={`font-mono-keep font-mono text-[1.9rem] sm:text-[2.6rem] font-bold leading-none tabular-nums-strict ${stageStyle.digitClass}`}
                >
                  {ss}
                </span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase text-[#94A3B8]">
                  {t.countdown.seconds}
                </span>
              </div>
            </div>
          )}

          {/* Subtle Locked Roster & Prize Choice Strip */}
          {stage !== 'final10' && (
            <p className="mt-1 hidden sm:block text-center text-[10px] font-semibold tracking-[0.09em] uppercase text-[#94A3B8]">
              {formatSquadCopy(t.countdown.lockedStrip, lang, squadCount)}
            </p>
          )}
        </div>
      </div>

      {/* FINAL 10 SECONDS CENTERED GSAP CRYO-CRIMSON SHOCKWAVE TAKEOVER */}
      {stage === 'final10' && finalDigit > 0 && (
        <div
          ref={burstWrapRef}
          aria-live="assertive"
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center"
        >
          {/* Radial Cryo-Crimson Flash */}
          <div
            ref={flashRef}
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(255, 26, 53, 0.36) 0%, rgba(34, 236, 255, 0.16) 38%, transparent 72%)',
              opacity: 0,
            }}
          />

          {/* Twin Expanding Cryo & Crimson Shockwave Rings */}
          <div
            ref={ringARef}
            aria-hidden="true"
            className="absolute h-48 w-48 sm:h-64 sm:w-64 rounded-full border-2 border-[#FF1A35]/85 shadow-[0_0_42px_rgba(255,26,53,0.62)]"
            style={{ opacity: 0 }}
          />
          <div
            ref={ringBRef}
            aria-hidden="true"
            className="absolute h-48 w-48 sm:h-64 sm:w-64 rounded-full border border-[#22ECFF]/75 shadow-[0_0_32px_rgba(34,236,255,0.45)]"
            style={{ opacity: 0 }}
          />

          {/* Monumental Digit */}
          <div
            ref={digitRef}
            className="relative flex flex-col items-center justify-center select-none"
          >
            <span
              className="font-mono-keep font-display text-[clamp(6.25rem,28vw,13rem)] font-bold leading-none tabular-nums-strict bg-gradient-to-b from-[#F2F8FF] via-[#22ECFF] to-[#FF1A35] bg-clip-text text-transparent"
              style={{
                filter:
                  'drop-shadow(0 0 38px rgba(34, 236, 255, 0.62)) drop-shadow(0 0 22px rgba(255, 26, 53, 0.55))',
              }}
            >
              {finalDigit}
            </span>
            <span className="mt-2 rounded-lg border border-[#FF1A35]/60 bg-[#080C16]/85 px-4 py-1 text-[11px] sm:text-xs font-bold tracking-[0.2em] uppercase text-[#22ECFF] backdrop-blur-md">
              {t.countdown.finalSecondsLabel}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
