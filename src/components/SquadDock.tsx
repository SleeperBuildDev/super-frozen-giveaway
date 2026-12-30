import { useMemo, useState } from 'react';
import { Crown, Search, Snowflake, Trophy, X } from 'lucide-react';
import type { CountdownStage, Language, SquadMember } from '../types/giveaway';
import { TRANSLATIONS } from '../i18n/translations';

export interface SquadDockProps {
  lang: Language;
  stage: CountdownStage;
  members: SquadMember[];
  activeMemberId: string | null;
  onSelectTeammate: (member: SquadMember) => void;
  onShowWinnerCard?: () => void;
  winnerCardHidden?: boolean;
}

function getTierRingClass(tier: SquadMember['tier'], isSelected: boolean): string {
  if (isSelected) {
    return 'ring-2 ring-[#22ECFF] shadow-[0_0_16px_rgba(34,236,255,0.68)]';
  }
  switch (tier) {
    case 'owner':
    case 'founder':
      return 'ring-2 ring-[#FF1A35]/85 shadow-[0_0_12px_rgba(255,26,53,0.45)]';
    case 'admin':
      return 'ring-2 ring-[#22ECFF]/70 shadow-[0_0_10px_rgba(34,236,255,0.28)]';
    default:
      return 'ring-1 ring-[#F2F8FF]/30';
  }
}

export function SquadDock({
  lang,
  stage,
  members,
  activeMemberId,
  onSelectTeammate,
  onShowWinnerCard,
  winnerCardHidden = false,
}: SquadDockProps) {
  const t = TRANSLATIONS[lang];
  const base = import.meta.env.BASE_URL || '/';
  const [query, setQuery] = useState('');

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '');
    if (!q) return members;
    return members.filter((m) => {
      const hay = [
        m.shortLabel,
        m.displayName,
        m.slug,
        m.username ?? '',
        m.role ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [members, query]);

  // Hide completely during 1v1 Cryo-Clash Gauntlet so center arena stays 100% open
  if (stage === 'roulette') {
    return null;
  }

  // Hide during crowned while Coronation Card is visible
  if (stage === 'crowned' && !winnerCardHidden) {
    return null;
  }

  return (
    <div
      className="pointer-events-none relative z-20 w-full px-3 sm:px-6"
      style={{ paddingBottom: 'max(0.7rem, env(safe-area-inset-bottom, 0.7rem))' }}
    >
      <div className="pointer-events-auto mx-auto w-full max-w-[540px] lg:max-w-[700px]">
        {/* CROWNED EXPLORE BAR */}
        {stage === 'crowned' && winnerCardHidden ? (
          <div className="cryo-glass-strong flex items-center justify-between gap-3 rounded-2xl p-3 sm:p-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FF1A35]/50 bg-[#FF1A35]/15 text-[#22ECFF]">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="truncate text-[13px] font-bold text-[#F2F8FF]">
                {t.dock.drawCompleteTitle}
              </p>
            </div>

            {onShowWinnerCard && (
              <button
                type="button"
                onClick={onShowWinnerCard}
                className="cryo-cyan-btn flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 text-[13px] font-bold cursor-pointer"
              >
                <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.dock.viewWinnerCard}</span>
              </button>
            )}
          </div>
        ) : (
          /* PRE-LOADED 25-MEMBER REAL-AVATAR SQUAD ROSTER DOCK */
          <div className="cryo-glass-strong relative rounded-2xl p-2.5 sm:p-3">
            {/* Subtle cyber crimson/cyan top border shimmer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-[#FF1A35]/70 via-[#22ECFF]/80 to-[#FF1A35]/70"
            />

            {/* Header Row: 25/25 Squad Locked + Compact Quick Search */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 shrink-0 items-center gap-1.5">
                <Snowflake
                  className="h-3.5 w-3.5 shrink-0 text-[#22ECFF]"
                  aria-hidden="true"
                />
                <span className="font-mono-keep text-[11px] sm:text-[12px] font-bold text-[#22ECFF] tabular-nums-strict">
                  {filteredMembers.length}/{members.length}
                </span>
                <span className="truncate text-[10.5px] sm:text-[11.5px] font-bold tracking-[0.08em] uppercase text-[#F2F8FF]">
                  {t.dock.squadLockedBadge}
                </span>
              </div>

              {/* Compact Search Input (16px to prevent iOS Safari/Telegram WebView zoom) */}
              <div className="flex min-w-0 max-w-[190px] sm:max-w-[230px] flex-1 items-center gap-1.5 rounded-lg border border-[#22ECFF]/22 bg-[#04060D]/85 px-2.5 focus-within:border-[#22ECFF]/75">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.dock.searchPlaceholder}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-label={t.dock.searchPlaceholder}
                  className="min-h-[34px] w-full min-w-0 bg-transparent text-[16px] sm:text-[13px] text-[#F2F8FF] placeholder-[#94A3B8]/75 focus:outline-none select-text"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={t.dock.clearSearch}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#94A3B8] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Horizontal Touch-Swipeable Real-Avatar Teammate Chip Strip */}
            <div className="squad-strip-scroll mt-2 flex items-center gap-2 overflow-x-auto pb-0.5 pt-1">
              {filteredMembers.length === 0 ? (
                <div className="flex min-h-[64px] w-full items-center justify-center gap-2 text-[12px] text-[#94A3B8]">
                  <span>{t.dock.noMatches}</span>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded-md border border-[#22ECFF]/35 bg-[#22ECFF]/10 px-2 py-0.5 text-[11px] font-semibold text-[#22ECFF] cursor-pointer"
                  >
                    {t.dock.clearSearch}
                  </button>
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const isSelected = activeMemberId === member.id;
                  const isLead = member.tier === 'owner' || member.tier === 'founder';
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => onSelectTeammate(member)}
                      aria-label={member.shortLabel}
                      className={`group flex min-h-[62px] w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'border-[#22ECFF]/80 bg-[#22ECFF]/14 -translate-y-0.5'
                          : 'border-white/8 bg-[#0A101E]/75 hover:border-[#22ECFF]/40 hover:bg-[#0E1629]'
                      }`}
                    >
                      <div className="relative">
                        <img
                          src={`${base}${member.avatarPath}`}
                          alt={member.shortLabel}
                          width={38}
                          height={38}
                          loading="eager"
                          decoding="async"
                          className={`h-[38px] w-[38px] rounded-full object-cover transition-transform duration-200 group-active:scale-95 ${getTierRingClass(
                            member.tier,
                            isSelected,
                          )}`}
                        />
                        {isLead && (
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#04060D] bg-[#FF1A35] text-white"
                          >
                            <Crown className="h-2 w-2" />
                          </span>
                        )}
                      </div>

                      <span
                        className={`w-full truncate text-center text-[10.5px] font-semibold leading-tight ${
                          isSelected ? 'text-[#22ECFF]' : 'text-[#E2E8F0]'
                        }`}
                      >
                        {member.shortLabel}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Compact 1-line Footer Guidance */}
            <p className="mt-1.5 truncate text-center text-[10.5px] font-medium text-[#94A3B8]">
              {t.dock.footerHint}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
