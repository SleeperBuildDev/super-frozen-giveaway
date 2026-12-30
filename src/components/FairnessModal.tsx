import { useEffect } from 'react';
import { Clock, Gem, Snowflake, Swords, Users, X } from 'lucide-react';
import type { DrawResult, Language } from '../types/giveaway';
import { SQUAD_MOTTO_MY } from '../data/roster';
import { TRANSLATIONS, formatSquadCopy } from '../i18n/translations';

export interface FairnessModalProps {
  open: boolean;
  lang: Language;
  squadCount: number;
  drawResult: DrawResult | null;
  onClose: () => void;
}

export function FairnessModal({
  open,
  lang,
  squadCount,
  drawResult,
  onClose,
}: FairnessModalProps) {
  const t = TRANSLATIONS[lang];
  const base = import.meta.env.BASE_URL || '/';
  const totalCount = drawResult?.totalMembers ?? squadCount;
  const winnerCount = drawResult?.winnerCount ?? Math.min(4, totalCount);
  const fmt = (tpl: string) => formatSquadCopy(tpl, lang, totalCount, winnerCount);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const facts = [
    {
      icon: Users,
      title: fmt(t.squadInfo.factRosterTitle),
      desc: fmt(t.squadInfo.factRosterDesc),
    },
    {
      icon: Gem,
      title: fmt(t.squadInfo.factPrizeTitle),
      desc: fmt(t.squadInfo.factPrizeDesc),
    },
    {
      icon: Clock,
      title: fmt(t.squadInfo.factClockTitle),
      desc: fmt(t.squadInfo.factClockDesc),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-info-modal-title"
      className="pointer-events-auto fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#04060D]/82 p-0 sm:p-5 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cryo-glass-strong cryo-scroll relative max-h-[88dvh] w-full max-w-[520px] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6">
        {/* Top Accent Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FF1A35] via-[#22ECFF] to-[#FF1A35]"
        />

        {/* Header with Animated Super FROZEN Sticker */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={`${base}assets/super-frozen-sticker.webp`}
              alt="Super FROZEN TEAM"
              width={64}
              height={64}
              className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 object-contain drop-shadow-[0_0_16px_rgba(255,26,53,0.45)]"
            />
            <div>
              <h2
                id="squad-info-modal-title"
                className="font-display text-[17px] sm:text-[19px] font-bold text-[#F2F8FF]"
              >
                {t.squadInfo.title}
              </h2>
              <p className="text-[12px] text-[#94A3B8]">{fmt(t.squadInfo.subtitle)}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.squadInfo.close}
            className="flex min-h-[44px] min-w-[44px] -mt-1 -mr-1 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Official Super FROZEN TEAM Burmese Motto */}
        <div className="mt-4 rounded-2xl border border-[#FF1A35]/40 bg-gradient-to-r from-[#180710]/90 via-[#0A1020]/90 to-[#071522]/90 px-4 py-3 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase text-[#22ECFF]">
            <Snowflake className="h-3 w-3" aria-hidden="true" />
            <span>{t.squadInfo.mottoLabel}</span>
          </div>
          <p
            className="font-my-accent mt-1 text-[13px] sm:text-[14px] font-semibold text-[#F2F8FF]"
            style={{
              fontFamily: "'MyanmarPhetsot', 'Pyidaungsu', sans-serif",
              letterSpacing: 0,
              lineHeight: 1.75,
            }}
          >
            {SQUAD_MOTTO_MY}
          </p>
        </div>

        {/* Squad & Prize Details */}
        <div className="mt-4">
          <h3 className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
            {t.squadInfo.factsHeading}
          </h3>
          <div className="mt-2 space-y-2">
            {facts.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0B1120]/85 p-3"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#22ECFF]/30 bg-[#22ECFF]/12 text-[#22ECFF]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-[#F2F8FF]">{item.title}</p>
                    <p className="mt-0.5 text-[12px] text-[#94A3B8]">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Midnight Arena Flow */}
        <div className="mt-4 rounded-2xl border border-[#22ECFF]/26 bg-[#0B1120] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-[#22ECFF]">
            <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.squadInfo.howHeading}</span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-[#CBD5E1]">{fmt(t.squadInfo.howDesc)}</p>
        </div>
      </div>
    </div>
  );
}
