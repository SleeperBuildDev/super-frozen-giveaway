import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Users, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../types/giveaway';
import { TRANSLATIONS } from '../i18n/translations';

export interface HeaderBarProps {
  lang: Language;
  onToggleLang: () => void;
  squadCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenFairness: () => void;
  onSecretAdminTrigger: () => void;
  isSimulationMode: boolean;
}

export function HeaderBar({
  lang,
  onToggleLang,
  squadCount,
  soundEnabled,
  onToggleSound,
  onOpenFairness,
  onSecretAdminTrigger,
  isSimulationMode,
}: HeaderBarProps) {
  const t = TRANSLATIONS[lang];
  const base = import.meta.env.BASE_URL || '/';
  const tapTimestampsRef = useRef<number[]>([]);
  const [showSoundHint, setShowSoundHint] = useState(true);

  useEffect(() => {
    if (soundEnabled) {
      setShowSoundHint(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setShowSoundHint(false), 7500);
    return () => window.clearTimeout(timer);
  }, [soundEnabled]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = [...tapTimestampsRef.current.filter((ts) => now - ts < 1800), now];
    tapTimestampsRef.current = recent;
    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      onSecretAdminTrigger();
    }
  };

  return (
    <header
      className="pointer-events-auto relative z-20 w-full border-b border-[#22ECFF]/20 bg-[#04060D]/80 backdrop-blur-xl"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      {/* Top cyber-cryo crimson-to-cyan hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-[#FF1A35]/70 via-[#22ECFF]/75 to-[#FF1A35]/70"
      />

      <div className="mx-auto flex h-[54px] sm:h-[60px] max-w-[1400px] items-center justify-between gap-1.5 sm:gap-3 px-2.5 sm:px-6">
        {/* Left: Real Group Logo + Super FROZEN TEAM + Live Looping Emoji WebP (5 rapid taps -> Admin) */}
        <button
          type="button"
          onClick={handleBrandTap}
          className="group flex min-h-[44px] min-w-0 shrink items-center gap-2 rounded-lg pr-1 text-left cursor-pointer"
          aria-label={t.brand.name}
        >
          <img
            src={`${base}assets/super-frozen-logo.png`}
            alt="Super FROZEN TEAM"
            width={34}
            height={34}
            className="h-[30px] w-[30px] sm:h-9 sm:w-9 shrink-0 rounded-full object-cover ring-1 ring-[#FF1A35]/70 shadow-[0_0_14px_rgba(255,26,53,0.45)] transition-transform duration-200 group-active:scale-95"
          />

          <div className="flex min-w-0 flex-col justify-center">
            <div className="flex items-center gap-1">
              <span className="brand-latin font-display truncate text-[12.5px] sm:text-[16px] font-bold tracking-[0.03em] sm:tracking-[0.06em] text-[#F2F8FF] leading-none">
                <span className="sm:hidden">Super FROZEN</span>
                <span className="hidden sm:inline">{t.brand.name}</span>
              </span>
              {/* Authentic looping animated squad emoji WebP */}
              <img
                src={`${base}assets/super-frozen-emoji.webp`}
                alt=""
                aria-hidden="true"
                width={20}
                height={20}
                className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px] shrink-0 object-contain drop-shadow-[0_0_8px_rgba(34,236,255,0.55)]"
              />
              {isSimulationMode && (
                <span className="hidden md:inline-flex items-center rounded border border-[#FF1A35]/60 bg-[#FF1A35]/18 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#FF6B7D] leading-none">
                  {t.brand.simulationTag}
                </span>
              )}
            </div>

            <span className="truncate text-[9.5px] sm:text-[11px] font-semibold text-[#22ECFF] leading-tight mt-0.5">
              <span className="sm:hidden">{t.brand.prizeShort}</span>
              <span className="hidden sm:inline">{t.brand.prizeFull}</span>
            </span>
          </div>
        </button>

        {/* Right: Tactical Squad Pill, Sound Toggle, EN|မြန်မာ, Fairness Shield */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* 25/25 Locked Squad Pill */}
          <div
            className="flex h-9 sm:h-10 items-center gap-1 rounded-lg border border-[#22ECFF]/25 bg-[#080C16]/90 px-1.5 sm:px-2.5"
            aria-label={`${squadCount}/${squadCount} ${t.header.squadLabel}`}
            title={`${squadCount}/${squadCount} ${t.header.squadLabel}`}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22ECFF] shadow-[0_0_8px_#22ECFF]"
            />
            <Users className="hidden sm:block h-3.5 w-3.5 shrink-0 text-[#22ECFF]" aria-hidden="true" />
            <span className="font-mono-keep font-mono text-[10.5px] sm:text-[12.5px] font-bold text-[#F2F8FF] tabular-nums-strict leading-none">
              {squadCount}/{squadCount}
            </span>
          </div>

          {/* Sound Toggle (BGM + Ice Shatter SFX) */}
          <div className="relative">
            <button
              type="button"
              data-sound-toggle="true"
              onClick={() => {
                setShowSoundHint(false);
                onToggleSound();
              }}
              aria-label={soundEnabled ? t.header.soundOn : t.header.soundOff}
              aria-pressed={soundEnabled}
              title={soundEnabled ? t.header.soundOn : t.header.soundHint}
              className={`flex min-h-[44px] min-w-[38px] sm:min-w-[44px] items-center justify-center rounded-lg border transition-all duration-200 cursor-pointer ${
                soundEnabled
                  ? 'border-[#22ECFF]/60 bg-[#22ECFF]/15 text-[#22ECFF] shadow-[0_0_16px_rgba(34,236,255,0.28)]'
                  : 'border-white/12 bg-[#080C16]/85 text-[#94A3B8] hover:border-[#22ECFF]/40 hover:text-[#F2F8FF]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {showSoundHint && !soundEnabled && (
              <div
                role="status"
                className="pointer-events-none absolute right-0 top-[calc(100%+6px)] hidden sm:flex whitespace-nowrap items-center gap-1.5 rounded-lg border border-[#22ECFF]/35 bg-[#080C16]/95 px-2.5 py-1 text-[11px] font-medium text-[#22ECFF] shadow-xl"
              >
                <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t.header.soundHint}</span>
              </div>
            )}
          </div>

          {/* Language Toggle: EN | မြန်မာ */}
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t.header.switchLangAria}
            className="flex min-h-[44px] items-center gap-1 rounded-lg border border-white/12 bg-[#080C16]/85 px-1.5 sm:px-3 text-[10.5px] sm:text-[12px] font-semibold transition-all duration-200 hover:border-[#22ECFF]/45 cursor-pointer"
          >
            <span
              className={`transition-colors ${
                lang === 'en' ? 'text-[#22ECFF]' : 'text-[#94A3B8]'
              }`}
            >
              EN
            </span>
            <span aria-hidden="true" className="text-white/25">
              |
            </span>
            <span
              className={`transition-colors ${
                lang === 'my' ? 'text-[#22ECFF]' : 'text-[#94A3B8]'
              }`}
              style={{ fontFamily: "'Pyidaungsu', sans-serif", letterSpacing: 0 }}
            >
              မြန်မာ
            </span>
          </button>

          {/* Squad Info & Provably Fair Modal Trigger */}
          <button
            type="button"
            onClick={onOpenFairness}
            aria-label={t.header.fairnessLabel}
            title={t.header.fairnessLabel}
            className="flex min-h-[44px] min-w-[38px] sm:min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#080C16]/85 px-1.5 sm:px-2.5 text-[#94A3B8] transition-all duration-200 hover:border-[#FF1A35]/50 hover:text-[#F2F8FF] cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#22ECFF]" aria-hidden="true" />
            <span className="hidden lg:inline text-[12px] font-medium text-[#F2F8FF]">
              {t.header.fairnessLabel}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
