import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Crosshair,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import type { Language, SquadMember } from '../types/giveaway';
import { TRANSLATIONS, formatSquadCopy } from '../i18n/translations';
import { verifyAdminPin } from '../lib/timeSync';

export interface AdminDrawerProps {
  open: boolean;
  lang: Language;
  members: SquadMember[];
  isSimulationMode: boolean;
  onClose: () => void;
  onSimulateRandom15s: () => void;
  onSimulateOfficial15s: () => void;
  onResetLive: () => void;
  onFocusMember: (member: SquadMember) => void;
}

export function AdminDrawer({
  open,
  lang,
  members,
  isSimulationMode,
  onClose,
  onSimulateRandom15s,
  onSimulateOfficial15s,
  onResetLive,
  onFocusMember,
}: AdminDrawerProps) {
  const t = TRANSLATIONS[lang];
  const base = import.meta.env.BASE_URL || '/';
  const fmt = (tpl: string) => formatSquadCopy(tpl, lang, members.length, 4);

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [checkingPin, setCheckingPin] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, '');
    if (!q) return members;
    return members.filter((m) =>
      [m.shortLabel, m.displayName, m.slug, m.username ?? '', m.role ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [members, searchQuery]);

  if (!open) return null;

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim() || checkingPin) return;
    setCheckingPin(true);
    setPinError(false);
    const ok = await verifyAdminPin(pinInput);
    setCheckingPin(false);
    if (ok) {
      setPinInput('');
      setUnlocked(true);
    } else {
      setPinError(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-drawer-title"
      className="pointer-events-auto fixed inset-0 z-40 flex justify-end bg-[#04060D]/80 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="cryo-glass-strong cryo-scroll flex h-[100dvh] w-full max-w-[430px] flex-col overflow-y-auto border-l border-[#22ECFF]/25">
        {/* Sticky Drawer Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-white/10 bg-[#070B14]/95 px-4 py-3.5 backdrop-blur-xl">
          <div className="min-w-0">
            <h2
              id="admin-drawer-title"
              className="font-display truncate text-[16px] font-bold text-[#F2F8FF]"
            >
              {t.admin.title}
            </h2>
            <p className="truncate text-[11px] text-[#94A3B8]">{t.admin.subtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {unlocked && (
              <button
                type="button"
                onClick={() => setUnlocked(false)}
                className="flex min-h-[40px] items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 text-[11px] font-semibold text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.admin.lockBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.admin.close}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 p-4">
          {!unlocked ? (
            /* PIN GATE (Zero plaintext PIN anywhere in code or UI!) */
            <form
              onSubmit={handleUnlock}
              className="mt-6 rounded-2xl border border-[#22ECFF]/28 bg-[#0A101E] p-5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FF1A35]/45 bg-[#FF1A35]/15 text-[#22ECFF]">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </div>

              <h3 className="mt-4 font-display text-[17px] font-bold text-[#F2F8FF]">
                {t.admin.pinTitle}
              </h3>
              <p className="mt-1 text-[12px] text-[#94A3B8]">{fmt(t.admin.pinDesc)}</p>

              <input
                type="password"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder={t.admin.pinPlaceholder}
                autoFocus
                autoComplete="current-password"
                className="mt-4 min-h-[46px] w-full rounded-xl border border-white/15 bg-[#04060D] px-3.5 text-[16px] text-[#F2F8FF] placeholder-[#94A3B8]/65 focus:border-[#22ECFF] focus:outline-none select-text"
              />

              {pinError && (
                <p role="alert" className="mt-2 text-[12px] font-medium text-[#FF6B7D]">
                  {t.admin.invalidPin}
                </p>
              )}

              <button
                type="submit"
                disabled={checkingPin || !pinInput.trim()}
                className="cryo-cyan-btn mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-bold cursor-pointer"
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>{t.admin.unlockBtn}</span>
              </button>
            </form>
          ) : (
            <>
              {/* 1. LOCAL 15s CRYO-CLASH REHEARSAL */}
              <section className="rounded-2xl border border-[#22ECFF]/30 bg-[#0A101E] p-4">
                <div className="flex items-center gap-2 text-[#22ECFF]">
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-[12px] font-bold tracking-[0.12em] uppercase">
                    {t.admin.simHeading}
                  </h3>
                </div>
                <p className="mt-1 text-[12px] text-[#94A3B8]">{fmt(t.admin.simDesc)}</p>

                {isSimulationMode && (
                  <p className="mt-2 rounded-lg border border-[#FF1A35]/45 bg-[#FF1A35]/14 px-2.5 py-1.5 text-[11px] font-semibold text-[#FF8A98]">
                    {t.admin.simActiveNotice}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSimulateRandom15s();
                      onClose();
                    }}
                    className="cryo-crimson-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-3.5 text-[13px] font-bold cursor-pointer"
                  >
                    <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.admin.simRunRandom}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSimulateOfficial15s();
                      onClose();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#22ECFF]/40 bg-[#22ECFF]/12 px-3.5 text-[12.5px] font-bold text-[#22ECFF] hover:bg-[#22ECFF]/22 cursor-pointer"
                  >
                    <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.admin.simRunOfficial}</span>
                  </button>

                  {isSimulationMode && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetLive();
                        onClose();
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 text-[12.5px] font-semibold text-[#F2F8FF] hover:bg-white/10 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t.admin.simResetLive}</span>
                    </button>
                  )}
                </div>
              </section>

              {/* 2. LOCKED SQUAD ROSTER INSPECTOR */}
              <section className="rounded-2xl border border-white/12 bg-[#0A101E] p-4">
                <div className="flex items-center gap-2 text-[#22ECFF]">
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-[12px] font-bold tracking-[0.12em] uppercase">
                    {t.admin.rosterHeading} ({members.length})
                  </h3>
                </div>

                <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-white/12 bg-[#04060D] px-3 focus-within:border-[#22ECFF]/65">
                  <Search className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.admin.rosterSearchPlaceholder}
                    className="min-h-[40px] w-full min-w-0 bg-transparent text-[15px] text-[#F2F8FF] placeholder-[#94A3B8]/65 focus:outline-none select-text"
                  />
                </div>

                <div className="cryo-scroll mt-3 max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
                  {filteredMembers.map((member, idx) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#060912] px-2.5 py-2"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="font-mono-keep w-5 shrink-0 text-[10px] text-[#94A3B8]">
                          #{idx + 1}
                        </span>
                        <img
                          src={`${base}${member.avatarPath}`}
                          alt={member.shortLabel}
                          width={32}
                          height={32}
                          className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[#22ECFF]/40"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-bold text-[#F2F8FF]">
                            {member.shortLabel}
                          </p>
                          <p className="font-mono-keep truncate text-[10.5px] text-[#94A3B8]">
                            {member.username ?? 'Private'}
                            {member.role ? ` · ${member.role}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onFocusMember(member);
                          onClose();
                        }}
                        className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#22ECFF]/35 bg-[#22ECFF]/10 px-2.5 text-[11px] font-semibold text-[#22ECFF] hover:bg-[#22ECFF]/20 cursor-pointer"
                      >
                        <Crosshair className="h-3 w-3" aria-hidden="true" />
                        <span>{t.admin.locateBtn}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
