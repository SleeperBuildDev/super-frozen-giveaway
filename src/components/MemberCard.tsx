import { Crosshair, Crown, ExternalLink, Lock, Shield, X } from 'lucide-react';
import type { Language, SquadMember } from '../types/giveaway';
import { TRANSLATIONS } from '../i18n/translations';

export interface MemberCardProps {
  lang: Language;
  member: SquadMember | null;
  onFocus3D: (member: SquadMember) => void;
  onClose: () => void;
}

export function MemberCard({ lang, member, onFocus3D, onClose }: MemberCardProps) {
  if (!member) return null;

  const t = TRANSLATIONS[lang];
  const base = import.meta.env.BASE_URL || '/';

  const tierLabel = (() => {
    switch (member.tier) {
      case 'owner':
        return t.dock.tierOwner;
      case 'founder':
        return t.dock.tierFounder;
      case 'admin':
        return t.dock.tierAdmin;
      default:
        return t.dock.tierMember;
    }
  })();

  const isLead = member.tier === 'owner' || member.tier === 'founder';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto mx-auto mb-2 w-full max-w-[390px] rounded-2xl border border-[#22ECFF]/40 bg-[#080C16]/94 p-3 shadow-[0_14px_44px_rgba(0,0,0,0.78),0_0_24px_rgba(34,236,255,0.16)] backdrop-blur-xl"
    >
      <div className="flex items-start gap-3">
        {/* Real Circular Telegram Profile Photo */}
        <div className="relative shrink-0">
          <img
            src={`${base}${member.avatarPath}`}
            alt={member.shortLabel}
            width={54}
            height={54}
            className={`h-[54px] w-[54px] rounded-full object-cover ${
              isLead
                ? 'ring-2 ring-[#FF1A35] shadow-[0_0_16px_rgba(255,26,53,0.5)]'
                : 'ring-2 ring-[#22ECFF]/80 shadow-[0_0_14px_rgba(34,236,255,0.35)]'
            }`}
          />
          <img
            src={`${base}assets/super-frozen-emoji.webp`}
            alt=""
            aria-hidden="true"
            width={20}
            height={20}
            className="absolute -bottom-1 -right-1 h-5 w-5 object-contain drop-shadow-[0_0_6px_rgba(34,236,255,0.65)]"
          />
        </div>

        {/* Identity & Role Tags */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                isLead
                  ? 'border border-[#FF1A35]/60 bg-[#FF1A35]/20 text-[#FF7A8A]'
                  : member.tier === 'admin'
                    ? 'border border-[#22ECFF]/45 bg-[#22ECFF]/15 text-[#22ECFF]'
                    : 'border border-white/15 bg-white/5 text-[#CBD5E1]'
              }`}
            >
              {isLead ? (
                <Crown className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              ) : (
                <Shield className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              )}
              <span>{tierLabel}</span>
            </span>

            {member.role && (
              <span className="truncate rounded border border-[#22ECFF]/25 bg-[#0E1526] px-1.5 py-0.5 text-[10px] font-semibold text-[#F2F8FF]">
                {member.role}
              </span>
            )}
          </div>

          <p className="mt-1 truncate text-[15px] font-bold text-[#F2F8FF]">
            {member.displayName}
          </p>

          {member.username ? (
            <p className="font-mono-keep truncate text-[12px] font-medium text-[#22ECFF]">
              {member.username}
            </p>
          ) : (
            <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#94A3B8]">
              <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t.memberCard.privateAccount}</span>
            </p>
          )}
        </div>

        {/* Dismiss */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t.memberCard.close}
          className="flex min-h-[44px] min-w-[44px] -mt-1.5 -mr-1.5 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Actions */}
      <div className={`mt-2.5 grid gap-2 ${member.telegramUrl ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          onClick={() => onFocus3D(member)}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#22ECFF]/40 bg-[#22ECFF]/12 px-3 text-[12.5px] font-bold text-[#22ECFF] hover:bg-[#22ECFF]/22 cursor-pointer"
        >
          <Crosshair className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.memberCard.locateIn3d}</span>
        </button>

        {member.telegramUrl && (
          <a
            href={member.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cryo-crimson-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-[12.5px] font-bold cursor-pointer"
          >
            <span className="truncate">{t.memberCard.openTelegram}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
