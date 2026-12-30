import { useEffect, useRef, useState } from 'react';
import type {
  BattlePhase,
  BattleRound,
  SolarSystemCanvasProps,
  SquadMember,
} from '../types/giveaway';
import { CryoArenaScene } from '../three/CryoArenaScene';

/**
 * Full-viewport True 3D WebGL Super FROZEN TEAM Cryo-Breach Arena &
 * Sticky-Side Midnight 1v1 Cryo-Clash Gauntlet Canvas.
 * Mobile-first (390x844 Telegram WebView) + 1440x900 Desktop interactive stage.
 */
export function SolarSystemCanvas(props: SolarSystemCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CryoArenaScene | null>(null);

  // Keep latest callbacks in refs so parent re-renders never recreate WebGL context
  const onSelectMemberRef = useRef<((member: SquadMember) => void) | undefined>(
    props.onSelectMember
  );
  const onFocusHandledRef = useRef<(() => void) | undefined>(
    props.onFocusHandled
  );
  const onBattleRoundChangeRef = useRef<
    ((round: BattleRound | null, phase: BattlePhase) => void) | undefined
  >(props.onBattleRoundChange);
  const onBattleImpactRef = useRef<((isFinal: boolean) => void) | undefined>(
    props.onBattleImpact
  );
  const onBattleCompleteRef = useRef<(() => void) | undefined>(
    props.onBattleComplete
  );

  onSelectMemberRef.current = props.onSelectMember;
  onFocusHandledRef.current = props.onFocusHandled;
  onBattleRoundChangeRef.current = props.onBattleRoundChange;
  onBattleImpactRef.current = props.onBattleImpact;
  onBattleCompleteRef.current = props.onBattleComplete;

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) =>
      setSystemReducedMotion(ev.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveReducedMotion = Boolean(
    props.reducedMotion || systemReducedMotion
  );

  const initialPropsRef = useRef<SolarSystemCanvasProps>({
    ...props,
    reducedMotion: effectiveReducedMotion,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let instance: CryoArenaScene | null = null;
    try {
      instance = new CryoArenaScene(
        container,
        {
          onSelectMember: (member) => onSelectMemberRef.current?.(member),
          onFocusHandled: () => onFocusHandledRef.current?.(),
          onContextLost: (lost) => setContextLost(lost),
          onBattleRoundChange: (round, phase) =>
            onBattleRoundChangeRef.current?.(round, phase),
          onBattleImpact: (isFinal) => onBattleImpactRef.current?.(isFinal),
          onBattleComplete: () => onBattleCompleteRef.current?.(),
        },
        initialPropsRef.current
      );
      sceneRef.current = instance;
      setWebglUnavailable(false);
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      instance?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.syncProps({
      members: props.members,
      stage: props.stage,
      secondsRemaining: props.secondsRemaining,
      focusMemberId: props.focusMemberId,
      onFocusHandled: props.onFocusHandled,
      winnerIds: props.winnerIds,
      battleLineup: props.battleLineup,
      battleRounds: props.battleRounds,
      onBattleRoundChange: props.onBattleRoundChange,
      onBattleImpact: props.onBattleImpact,
      onBattleComplete: props.onBattleComplete,
      onSelectMember: props.onSelectMember,
      reducedMotion: effectiveReducedMotion,
    });
  }, [
    props.members,
    props.stage,
    props.secondsRemaining,
    props.focusMemberId,
    props.onFocusHandled,
    props.winnerIds,
    props.battleLineup,
    props.battleRounds,
    props.onBattleRoundChange,
    props.onBattleImpact,
    props.onBattleComplete,
    props.onSelectMember,
    effectiveReducedMotion,
  ]);

  const logoSrc = `${import.meta.env.BASE_URL}assets/super-frozen-logo.png`;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 h-full w-full overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, rgba(255, 26, 53, 0.16) 0%, rgba(13, 5, 12, 0.88) 38%, #04060D 100%)',
      }}
    >
      {/* Graceful Cryo-Breach obsidian + cyan/crimson fallback if WebGL is unavailable or restoring */}
      {(webglUnavailable || contextLost) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative flex flex-col items-center justify-center -translate-y-4">
            <div
              className="absolute h-64 w-64 rounded-full blur-3xl opacity-60"
              style={{
                background:
                  'radial-gradient(circle, rgba(34,236,255,0.45) 0%, rgba(255,26,53,0.28) 55%, transparent 76%)',
              }}
            />
            <img
              src={logoSrc}
              alt="Super FROZEN TEAM"
              className="relative h-44 w-44 rounded-full border-2 border-[#22ECFF]/70 object-cover shadow-[0_0_32px_rgba(255,26,53,0.5)]"
            />
            {contextLost && (
              <span className="mt-3 rounded-full border border-[#22ECFF]/40 bg-[#04060D]/85 px-3 py-1 text-xs font-medium tracking-wide text-[#22ECFF]">
                Restoring Cryo-Breach 3D Core…
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SolarSystemCanvas;
