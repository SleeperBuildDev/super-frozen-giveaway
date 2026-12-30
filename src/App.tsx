import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BattlePhase,
  BattleRound,
  CountdownStage,
  DrawResult,
  Language,
  PrizeChoice,
  SquadMember,
} from './types/giveaway';
import { SQUAD_ROSTER } from './data/roster';
import { DEFAULT_TARGET_DRAW_AT_MS, computeProvablyFairWinner } from './lib/fairness';
import { getSyncedNowMs, syncServerTimeOffsetMs } from './lib/timeSync';
import { setHardRefreshPaused } from './lib/versionGuard';
import { soundEngine } from './lib/soundEngine';
import { SolarSystemCanvas } from './components/SolarSystemCanvas';
import { HeaderBar } from './components/HeaderBar';
import { CountdownHUD } from './components/CountdownHUD';
import { SquadDock } from './components/SquadDock';
import { MemberCard } from './components/MemberCard';
import { WinnerOverlay } from './components/WinnerOverlay';
import { FairnessModal } from './components/FairnessModal';
import { AdminDrawer } from './components/AdminDrawer';

const LANG_STORAGE_KEY = 'super_frozen_lang_v1';
const SOLE_WINNER_DELAY_MS = 1800;

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'my') return saved;
  } catch {
    // ignore storage restrictions
  }
  return 'en';
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function App() {
  const [lang, setLang] = useState<Language>(readInitialLanguage);
  const [reducedMotion, setReducedMotion] = useState<boolean>(readReducedMotion);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => soundEngine.isEnabled());

  // Local Simulation Rehearsal state (never mutates official Dec 31 midnight draw!)
  const [simState, setSimState] = useState<{
    active: boolean;
    targetAtMs: number;
    salt?: string;
    isRandomTest: boolean;
  }>({
    active: false,
    targetAtMs: 0,
    salt: undefined,
    isRandomTest: false,
  });

  // Countdown & 1v1 Cryo-Clash Gauntlet state
  const [nowMs, setNowMs] = useState<number>(() => getSyncedNowMs());
  const [ceremonyPhase, setCeremonyPhase] = useState<'idle' | 'roulette' | 'crowned'>('idle');
  const [drawResult, setDrawResult] = useState<DrawResult | null>(null);
  const [battlePhase, setBattlePhase] = useState<BattlePhase | null>(null);
  const [currentBattleRound, setCurrentBattleRound] = useState<BattleRound | null>(null);
  const [impactTick, setImpactTick] = useState(0);
  const [selectedPrize, setSelectedPrize] = useState<PrizeChoice>('premium_3m');
  const [winnerCardHidden, setWinnerCardHidden] = useState(false);

  // Interactive 3D & Modals state
  const [focusMemberId, setFocusMemberId] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<SquadMember | null>(null);
  const [fairnessOpen, setFairnessOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('admin') === '1';
  });

  const lastSoundSecondRef = useRef<number | null>(null);
  const battleFallbackTimerRef = useRef<number | null>(null);
  const drawStartedKeyRef = useRef<string | null>(null);
  const ceremonyPhaseRef = useRef<'idle' | 'roulette' | 'crowned'>('idle');
  ceremonyPhaseRef.current = ceremonyPhase;

  // Sync <html lang="..." data-lang="..."> & persist preference
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage restrictions
    }
  }, [lang]);

  // Watch prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Initialize SoundEngine subscription + looping low-volume BGM smart autoplay
  useEffect(() => {
    const unsub = soundEngine.subscribe(setSoundEnabled);
    const cleanupAutoplay = soundEngine.initAutoplay();
    return () => {
      cleanupAutoplay();
      unsub();
    };
  }, []);

  // Sync authoritative server clock on mount and every 60s
  useEffect(() => {
    let active = true;
    const syncTime = async () => {
      await syncServerTimeOffsetMs();
      if (active && !simState.active) {
        setNowMs(getSyncedNowMs());
      }
    };
    void syncTime();
    const id = window.setInterval(() => {
      void syncTime();
    }, 60_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [simState.active]);

  // High-resolution countdown clock tick (100ms)
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(simState.active ? Date.now() : getSyncedNowMs());
    }, 100);
    return () => window.clearInterval(id);
  }, [simState.active]);

  const activeTargetAtMs = simState.active ? simState.targetAtMs : DEFAULT_TARGET_DRAW_AT_MS;
  const secondsRemaining = Math.max(0, (activeTargetAtMs - nowMs) / 1000);

  const stage: CountdownStage = useMemo(() => {
    if (secondsRemaining <= 0) {
      return ceremonyPhase === 'crowned' ? 'crowned' : 'roulette';
    }
    if (secondsRemaining <= 10) return 'final10';
    if (secondsRemaining <= 60) return 'hyperdrive';
    if (secondsRemaining <= 600) return 'ignition';
    return 'calm';
  }, [secondsRemaining, ceremonyPhase]);

  // Reset ceremony cleanly whenever countdown target is in the future
  useEffect(() => {
    if (secondsRemaining > 0.5) {
      if (battleFallbackTimerRef.current !== null) {
        window.clearTimeout(battleFallbackTimerRef.current);
        battleFallbackTimerRef.current = null;
      }
      drawStartedKeyRef.current = null;
      if (ceremonyPhase !== 'idle') setCeremonyPhase('idle');
      if (drawResult !== null) setDrawResult(null);
      if (battlePhase !== null) setBattlePhase(null);
      if (currentBattleRound !== null) setCurrentBattleRound(null);
      if (winnerCardHidden) setWinnerCardHidden(false);
    }
  }, [
    secondsRemaining,
    ceremonyPhase,
    drawResult,
    battlePhase,
    currentBattleRound,
    winnerCardHidden,
  ]);

  const completeBattleToCrown = useCallback(() => {
    if (battleFallbackTimerRef.current !== null) {
      window.clearTimeout(battleFallbackTimerRef.current);
      battleFallbackTimerRef.current = null;
    }
    if (ceremonyPhaseRef.current === 'crowned') return;
    setBattlePhase('done');
    setCeremonyPhase('crowned');
    soundEngine.playWinnerFanfare();
  }, []);

  const startCryoClashGauntlet = useCallback(
    async (drawTimestampMs: number, salt?: string) => {
      if (battleFallbackTimerRef.current !== null) {
        window.clearTimeout(battleFallbackTimerRef.current);
        battleFallbackTimerRef.current = null;
      }

      const result = await computeProvablyFairWinner(SQUAD_ROSTER, drawTimestampMs, salt);
      setDrawResult(result);
      setWinnerCardHidden(false);
      setSelectedMember(null);
      setCurrentBattleRound(null);

      if (!result) {
        setBattlePhase('done');
        setCeremonyPhase('crowned');
        return;
      }

      setBattlePhase('align');
      setCeremonyPhase('roulette');

      if (result.battleRounds.length === 0) {
        soundEngine.playAlignSweep();
        battleFallbackTimerRef.current = window.setTimeout(() => {
          completeBattleToCrown();
        }, reducedMotion ? 600 : SOLE_WINNER_DELAY_MS);
        return;
      }

      // Safety fallback ceiling if WebGL is unavailable or reduced-motion skips 3D clash callbacks
      const safetyCeilingMs = reducedMotion
        ? 4500
        : Math.max(32_000, result.battleRounds.length * 1600 + 10_000);
      battleFallbackTimerRef.current = window.setTimeout(() => {
        completeBattleToCrown();
      }, safetyCeilingMs);
    },
    [reducedMotion, completeBattleToCrown],
  );

  // Trigger deterministic 1v1 Cryo-Clash Gauntlet the moment timer hits 00:00:00
  useEffect(() => {
    if (secondsRemaining > 0) return;

    const effectiveDrawMs =
      simState.active && !simState.isRandomTest
        ? DEFAULT_TARGET_DRAW_AT_MS
        : activeTargetAtMs;
    const drawKey = `${simState.active ? 'sim' : 'live'}|${effectiveDrawMs}|${simState.salt ?? 'official'}`;
    if (drawStartedKeyRef.current === drawKey) return;

    drawStartedKeyRef.current = drawKey;
    void startCryoClashGauntlet(effectiveDrawMs, simState.salt);
  }, [
    secondsRemaining,
    simState.active,
    simState.isRandomTest,
    simState.salt,
    activeTargetAtMs,
    startCryoClashGauntlet,
  ]);

  useEffect(() => {
    return () => {
      if (battleFallbackTimerRef.current !== null) {
        window.clearTimeout(battleFallbackTimerRef.current);
      }
    };
  }, []);

  // Pause background version checks during final10 & 1v1 Cryo-Clash so active battles never reload mid-animation
  useEffect(() => {
    setHardRefreshPaused(stage === 'final10' || stage === 'roulette');
    return () => {
      setHardRefreshPaused(false);
    };
  }, [stage]);

  // Audio stage energy & countdown pulses
  useEffect(() => {
    soundEngine.setStageEnergy(stage);
  }, [stage]);

  useEffect(() => {
    const intSec = Math.ceil(secondsRemaining);
    if (intSec === lastSoundSecondRef.current) return;
    lastSoundSecondRef.current = intSec;

    if (stage === 'hyperdrive' && intSec > 10 && intSec <= 60) {
      soundEngine.playHyperdriveTick(intSec <= 15);
    } else if (stage === 'final10' && intSec >= 1 && intSec <= 10) {
      soundEngine.playFinalCountdownHit(intSec);
    }
  }, [secondsRemaining, stage]);

  // 3D Battle Callbacks -> HUD + Ice Shatter Audio FX
  const handleBattleRoundChange = useCallback(
    (round: BattleRound | null, phase: BattlePhase) => {
      setBattlePhase(phase);
      setCurrentBattleRound(round);
      if (phase === 'align') {
        soundEngine.playAlignSweep();
      } else if (phase === 'duel') {
        soundEngine.playBattleStep();
      }
    },
    [],
  );

  const handleBattleImpact = useCallback((isFinal: boolean) => {
    soundEngine.playBallCrash(isFinal);
    setImpactTick((prev) => prev + 1);
  }, []);

  const handleBattleComplete = useCallback(() => {
    completeBattleToCrown();
  }, [completeBattleToCrown]);

  // UI Handlers
  const handleToggleLang = useCallback(() => {
    soundEngine.playUiTap();
    setLang((prev) => (prev === 'en' ? 'my' : 'en'));
  }, []);

  const handleToggleSound = useCallback(() => {
    void soundEngine.toggle();
  }, []);

  const handleFocusMember = useCallback((member: SquadMember) => {
    soundEngine.playCryoChime();
    setSelectedMember(member);
    setFocusMemberId(null);
    window.setTimeout(() => {
      setFocusMemberId(member.id);
    }, 16);
  }, []);

  const handleFocusHandled = useCallback(() => {
    setFocusMemberId(null);
  }, []);

  const handleSimulateRandom15s = useCallback(() => {
    if (battleFallbackTimerRef.current !== null) {
      window.clearTimeout(battleFallbackTimerRef.current);
      battleFallbackTimerRef.current = null;
    }
    drawStartedKeyRef.current = null;
    lastSoundSecondRef.current = null;
    setCeremonyPhase('idle');
    setDrawResult(null);
    setBattlePhase(null);
    setCurrentBattleRound(null);
    setWinnerCardHidden(false);
    setSelectedMember(null);

    const freshSalt = `rand_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const targetAtMs = Date.now() + 15_400;
    setNowMs(Date.now());
    setSimState({
      active: true,
      targetAtMs,
      salt: freshSalt,
      isRandomTest: true,
    });
  }, []);

  const handleSimulateOfficial15s = useCallback(() => {
    if (battleFallbackTimerRef.current !== null) {
      window.clearTimeout(battleFallbackTimerRef.current);
      battleFallbackTimerRef.current = null;
    }
    drawStartedKeyRef.current = null;
    lastSoundSecondRef.current = null;
    setCeremonyPhase('idle');
    setDrawResult(null);
    setBattlePhase(null);
    setCurrentBattleRound(null);
    setWinnerCardHidden(false);
    setSelectedMember(null);

    const targetAtMs = Date.now() + 15_400;
    setNowMs(Date.now());
    setSimState({
      active: true,
      targetAtMs,
      salt: undefined,
      isRandomTest: false,
    });
  }, []);

  const handleResetLive = useCallback(() => {
    if (battleFallbackTimerRef.current !== null) {
      window.clearTimeout(battleFallbackTimerRef.current);
      battleFallbackTimerRef.current = null;
    }
    drawStartedKeyRef.current = null;
    lastSoundSecondRef.current = null;
    setCeremonyPhase('idle');
    setDrawResult(null);
    setBattlePhase(null);
    setCurrentBattleRound(null);
    setWinnerCardHidden(false);
    setSimState({
      active: false,
      targetAtMs: 0,
      salt: undefined,
      isRandomTest: false,
    });
    setNowMs(getSyncedNowMs());
  }, []);

  const handleReplayBattle = useCallback(() => {
    soundEngine.playUiTap();
    const effectiveDrawMs =
      simState.active && !simState.isRandomTest
        ? DEFAULT_TARGET_DRAW_AT_MS
        : activeTargetAtMs;
    void startCryoClashGauntlet(effectiveDrawMs, simState.salt);
  }, [simState.active, simState.isRandomTest, simState.salt, activeTargetAtMs, startCryoClashGauntlet]);

  const winnerIds = useMemo(
    () => (drawResult ? drawResult.winners.map((w) => w.id) : []),
    [drawResult],
  );

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#04060D] text-[#F2F8FF] select-none">
      {/* LAYER 0: Full-Bleed 3D Cryo-Breach Super FROZEN Arena Canvas */}
      <div className="fixed inset-0 z-0">
        <SolarSystemCanvas
          members={SQUAD_ROSTER}
          stage={stage}
          secondsRemaining={secondsRemaining}
          focusMemberId={focusMemberId}
          onFocusHandled={handleFocusHandled}
          winnerIds={winnerIds}
          battleLineup={drawResult?.battleLineup}
          battleRounds={drawResult?.battleRounds}
          onBattleRoundChange={handleBattleRoundChange}
          onBattleImpact={handleBattleImpact}
          onBattleComplete={handleBattleComplete}
          onSelectMember={(member) => {
            soundEngine.playUiTap();
            setSelectedMember(member);
          }}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Subtle Abyssal Cryo-Crimson Top & Bottom Vignettes for crisp HUD legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[5] h-40 bg-gradient-to-b from-[#04060D]/82 via-[#04060D]/32 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] h-48 bg-gradient-to-t from-[#04060D]/90 via-[#04060D]/36 to-transparent"
      />

      {/* LAYER 1: Mobile-First Cryo-Breach HUD Shell (Center open for 3D Core & 25 Photo Balls!) */}
      <div className="pointer-events-none relative z-10 flex h-[100dvh] w-full flex-col justify-between">
        {/* Top Stack: HeaderBar + Compact CountdownHUD */}
        <div className="flex w-full flex-col">
          <HeaderBar
            lang={lang}
            onToggleLang={handleToggleLang}
            squadCount={SQUAD_ROSTER.length}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onOpenFairness={() => {
              soundEngine.playUiTap();
              setFairnessOpen(true);
            }}
            onSecretAdminTrigger={() => {
              soundEngine.playUiTap();
              setAdminOpen(true);
            }}
            isSimulationMode={simState.active}
          />

          <CountdownHUD
            lang={lang}
            stage={stage}
            secondsRemaining={secondsRemaining}
            targetDrawAtMs={activeTargetAtMs}
            squadCount={SQUAD_ROSTER.length}
            isSimulationMode={simState.active}
            onExitSimulation={handleResetLive}
            reducedMotion={reducedMotion}
          />
        </div>

        {/* Center Unobstructed 3D Arena Window */}
        <div className="pointer-events-none flex-1" />

        {/* Bottom Thumb-Zone Stack: Selected MemberCard + Real-Avatar SquadDock */}
        <div className="flex w-full flex-col">
          <div className="px-3 sm:px-6">
            <MemberCard
              lang={lang}
              member={selectedMember}
              onFocus3D={handleFocusMember}
              onClose={() => setSelectedMember(null)}
            />
          </div>

          <SquadDock
            lang={lang}
            stage={stage}
            members={SQUAD_ROSTER}
            activeMemberId={selectedMember?.id ?? focusMemberId}
            onSelectTeammate={handleFocusMember}
            onShowWinnerCard={() => setWinnerCardHidden(false)}
            winnerCardHidden={winnerCardHidden}
          />
        </div>
      </div>

      {/* LAYER 2: 1v1 Cryo-Clash Arena HUD & Top 4 Winners Coronation Card */}
      <WinnerOverlay
        lang={lang}
        stage={stage}
        squadCount={SQUAD_ROSTER.length}
        drawResult={drawResult}
        battlePhase={battlePhase}
        currentRound={currentBattleRound}
        impactTick={impactTick}
        selectedPrize={selectedPrize}
        onSelectPrize={setSelectedPrize}
        isSimulationMode={simState.active}
        hiddenByUser={winnerCardHidden}
        onDismissTo3D={() => setWinnerCardHidden(true)}
        onReplayBattle={handleReplayBattle}
        onExitSimulation={handleResetLive}
        reducedMotion={reducedMotion}
      />

      {/* LAYER 3: Squad & Prize Info Modal */}
      <FairnessModal
        open={fairnessOpen}
        lang={lang}
        squadCount={SQUAD_ROSTER.length}
        drawResult={drawResult}
        onClose={() => setFairnessOpen(false)}
      />

      {/* LAYER 3: PIN-Gated Cryo Command Preview Drawer */}
      <AdminDrawer
        open={adminOpen}
        lang={lang}
        members={SQUAD_ROSTER}
        isSimulationMode={simState.active}
        onClose={() => setAdminOpen(false)}
        onSimulateRandom15s={handleSimulateRandom15s}
        onSimulateOfficial15s={handleSimulateOfficial15s}
        onResetLive={handleResetLive}
        onFocusMember={handleFocusMember}
      />
    </div>
  );
}

export default App;
