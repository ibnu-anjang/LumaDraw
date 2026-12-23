import type { CSSProperties } from 'react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SlotSpinRequest } from './components/SlotDrum';
import { WheelSpinRequest } from './components/SpinWheel';
import { StageDisplay } from './components/StageDisplay';
import {
  DEFAULT_POOL_ID,
  DEFAULT_POOLS,
  DEFAULT_SETTINGS,
  SAMPLE_PARTICIPANTS,
  SAMPLE_PRIZES,
} from './data/sampleData';
import {
  DrawCount,
  DrawDuration,
  DrawMode,
  DrawRecord,
  EventSettings,
  Participant,
  ParticipantPool,
  PersistedState,
  Prize,
  StageWinnerDisplayMode,
} from './types';
import { soundEngine } from './utils/audio';
import { getExcludedParticipantIds, selectDrawWinners } from './utils/draw';
import { clearStoredState, getInitialState, saveState } from './utils/storage';
import { createSyncChannel, SyncMessage } from './utils/sync';
import { getThemePreset, getThemeStyle } from './utils/themes';

const CURRENT_BUILD_ID =
  typeof __LUMADRAW_BUILD_ID__ !== 'undefined' ? __LUMADRAW_BUILD_ID__ : 'dev';

const OperatorConsole = lazy(() =>
  import('./components/OperatorConsole').then((m) => ({ default: m.OperatorConsole }))
);
const HistoryPanel = lazy(() =>
  import('./components/HistoryPanel').then((m) => ({ default: m.HistoryPanel }))
);
const SettingsDrawer = lazy(() =>
  import('./components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);
const HelpModal = lazy(() =>
  import('./components/HelpModal').then((m) => ({ default: m.HelpModal }))
);

function formatTimeHHMMSS(date = new Date()): string {
  return date.toTimeString().slice(0, 8);
}

function formatPrizeDisplayName(prize?: Prize): string {
  if (!prize) return 'Hadiah';
  const cat = prize.category.trim();
  return cat ? `${cat} — ${prize.name}` : prize.name;
}

export default function App() {
  const isStandaloneViewer = useMemo(
    () => new URLSearchParams(window.location.search).get('view') === 'stage',
    []
  );
  const initial = useMemo(() => getInitialState(), []);

  const [pools, setPools] = useState<ParticipantPool[]>(initial.pools);
  const [participants, setParticipants] = useState<Participant[]>(initial.participants);
  const [prizes, setPrizes] = useState<Prize[]>(initial.prizes);
  const [history, setHistory] = useState<DrawRecord[]>(initial.history);
  const [settings, setSettings] = useState<EventSettings>(initial.settings);
  const [activePrizeId, setActivePrizeId] = useState<string>(initial.activePrizeId);

  const [drawMode, setDrawMode] = useState<DrawMode>('slot');
  const [drawDuration, setDrawDuration] = useState<DrawDuration>(4500);
  const [drawCount, setDrawCount] = useState<DrawCount>(1);
  const [isDrawing, setIsDrawing] = useState(false);

  const [slotSpinRequest, setSlotSpinRequest] = useState<SlotSpinRequest | null>(null);
  const [wheelSpinRequest, setWheelSpinRequest] = useState<WheelSpinRequest | null>(null);
  const [lastDrawnIds, setLastDrawnIds] = useState<string[]>([]);
  const [stageWinnerDisplayMode, setStageWinnerDisplayMode] =
    useState<StageWinnerDisplayMode>('latest');

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);
  const [storageWarning, setStorageWarning] = useState(false);
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [recapFilterPrizeId, setRecapFilterPrizeId] = useState<string>('all');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isViewerPreview, setIsViewerPreview] = useState(false);
  const [viewerConnected, setViewerConnected] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [pendingForfeitReplByPrize, setPendingForfeitReplByPrize] = useState<
    Record<string, number>
  >({});

  const pendingPrizeIdRef = useRef<string>(activePrizeId);
  const pendingConsumedPresetsRef = useRef<{ prizeId: string; ids: string[] } | null>(null);
  const syncChannelRef = useRef<ReturnType<typeof createSyncChannel> | null>(null);
  const latestSyncPayloadRef = useRef<Parameters<ReturnType<typeof createSyncChannel>['post']>[0] | null>(null);
  const latestPersistRef = useRef<PersistedState | null>(null);
  const lastViewerPongRef = useRef<number>(0);
  const countdownTimerRef = useRef<number | null>(null);

  const [syncedThemeOverride, setSyncedThemeOverride] = useState<{
    isLight: boolean;
    cssVars: Record<string, string>;
  } | null>(null);

  const activeTheme = useMemo(
    () => getThemePreset(settings.themePreset, settings.customColors),
    [settings.themePreset, settings.customColors]
  );
  const effectiveIsLight = isStandaloneViewer && syncedThemeOverride
    ? syncedThemeOverride.isLight
    : Boolean(activeTheme.isLight);
  const themeStyle = useMemo(
    () =>
      isStandaloneViewer && syncedThemeOverride
        ? (syncedThemeOverride.cssVars as unknown as CSSProperties)
        : getThemeStyle(settings.themePreset, settings.customColors),
    [isStandaloneViewer, syncedThemeOverride, settings.themePreset, settings.customColors]
  );

  // Clear synced override whenever local settings theme changes normally
  useEffect(() => {
    setSyncedThemeOverride(null);
  }, [settings.themePreset, settings.customColors]);

  // Apply unified theme CSS variables & light/dark tone directly to :root so portals, Viewer, body, and scrollbars stay 100% synced
  useEffect(() => {
    const vars =
      isStandaloneViewer && syncedThemeOverride
        ? syncedThemeOverride.cssVars
        : activeTheme.cssVars;
    const root = document.documentElement;
    root.setAttribute('data-theme-tone', effectiveIsLight ? 'light' : 'dark');
    Object.entries(vars).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    document.body.style.backgroundColor = vars['--ld-bg-bot'] || '';
    document.body.style.color = vars['--ld-text-main'] || '';
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta && vars['--ld-bg-top']) {
      themeColorMeta.setAttribute('content', vars['--ld-bg-top']);
    }
  }, [activeTheme, effectiveIsLight, isStandaloneViewer, syncedThemeOverride]);

  useEffect(() => {
    soundEngine.setMuted(settings.soundMuted);
  }, [settings.soundMuted]);

  useEffect(() => {
    if (isStandaloneViewer) return;
    const state: PersistedState = {
      pools,
      participants,
      prizes,
      history,
      settings,
      activePrizeId,
    };
    latestPersistRef.current = state;

    const timerId = window.setTimeout(() => {
      const res = saveState(state);
      setStorageWarning(Boolean(!res.ok && res.quotaExceeded));
    }, 250);

    return () => window.clearTimeout(timerId);
  }, [isStandaloneViewer, pools, participants, prizes, history, settings, activePrizeId]);

  // Flush theme & branding changes immediately to localStorage so standalone Viewer tabs always mount with latest theme
  useEffect(() => {
    if (isStandaloneViewer || !latestPersistRef.current) return;
    const res = saveState({
      ...latestPersistRef.current,
      settings,
    });
    setStorageWarning(Boolean(!res.ok && res.quotaExceeded));
  }, [isStandaloneViewer, settings.themePreset, settings.customColors]);

  // Cross-tab localStorage fallback sync for Standalone Viewer (complements BroadcastChannel)
  useEffect(() => {
    if (!isStandaloneViewer) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'lumadraw_state_v1' || !e.newValue) return;
      const synced = getInitialState();
      setPools(synced.pools);
      setParticipants(synced.participants);
      setPrizes(synced.prizes);
      setHistory(synced.history);
      setSettings(synced.settings);
      setActivePrizeId(synced.activePrizeId);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isStandaloneViewer]);

  useEffect(() => {
    if (isStandaloneViewer) return;
    const flushState = () => {
      if (latestPersistRef.current) {
        saveState(latestPersistRef.current);
      }
    };
    window.addEventListener('beforeunload', flushState);
    return () => {
      window.removeEventListener('beforeunload', flushState);
      flushState();
    };
  }, [isStandaloneViewer]);

  // Dual-Screen BroadcastChannel Sync
  useEffect(() => {
    const payload = {
      pools,
      participants,
      prizes,
      history,
      settings,
      activePrizeId,
      drawMode,
      drawDuration,
      drawCount,
      lastDrawnIds,
      stageWinnerDisplayMode,
      isRecapOpen,
      recapFilterPrizeId,
      buildId: CURRENT_BUILD_ID,
      resolvedTheme: {
        isLight: Boolean(activeTheme.isLight),
        cssVars: activeTheme.cssVars,
      },
    };
    latestSyncPayloadRef.current = { type: 'SYNC_STATE', payload };
    if (!isStandaloneViewer) {
      syncChannelRef.current?.post({ type: 'SYNC_STATE', payload });
    }
  }, [
    isStandaloneViewer,
    pools,
    participants,
    prizes,
    history,
    settings,
    activePrizeId,
    activeTheme,
    drawMode,
    drawDuration,
    drawCount,
    lastDrawnIds,
    stageWinnerDisplayMode,
    isRecapOpen,
    recapFilterPrizeId,
  ]);

  useEffect(() => {
    const channel = createSyncChannel((msg: SyncMessage) => {
      if (isStandaloneViewer) {
        if (msg.type === 'SYNC_STATE') {
          const s = msg.payload;
          if (s.buildId && CURRENT_BUILD_ID !== 'dev' && s.buildId !== CURRENT_BUILD_ID) {
            window.location.reload();
            return;
          }
          if (s.resolvedTheme) {
            setSyncedThemeOverride(s.resolvedTheme);
          }
          setPools(s.pools);
          setParticipants(s.participants);
          setPrizes(s.prizes);
          setHistory(s.history);
          setSettings(s.settings);
          setActivePrizeId(s.activePrizeId);
          setDrawMode(s.drawMode);
          setDrawDuration(s.drawDuration);
          setDrawCount(s.drawCount);
          setLastDrawnIds(s.lastDrawnIds);
          setStageWinnerDisplayMode(s.stageWinnerDisplayMode || 'latest');
          setIsRecapOpen(s.isRecapOpen);
          setRecapFilterPrizeId(s.recapFilterPrizeId);
        } else if (msg.type === 'VIEWER_PING') {
          channel.post({ type: 'VIEWER_PONG' });
        } else if (msg.type === 'COUNTDOWN') {
          setCountdownValue(msg.payload.value);
          if (msg.payload.value !== null) {
            soundEngine.playCountdownBeep(msg.payload.value);
          }
        } else if (msg.type === 'START_DRAW') {
          const { reqId, winners, drawMode: mode, drawDuration: dur, prizeId } = msg.payload;
          setCountdownValue(null);
          pendingPrizeIdRef.current = prizeId;
          setDrawMode(mode);
          setDrawDuration(dur);
          setIsDrawing(true);
          setLastDrawnIds([]);
          if (mode === 'slot') {
            setSlotSpinRequest({ id: reqId, winners, durationMs: dur });
          } else {
            setWheelSpinRequest({ id: reqId, winners, durationMs: dur });
          }
        }
      } else {
        if (msg.type === 'REQUEST_SYNC') {
          lastViewerPongRef.current = Date.now();
          setViewerConnected(true);
          if (latestSyncPayloadRef.current) {
            channel.post(latestSyncPayloadRef.current);
          }
        } else if (msg.type === 'VIEWER_PONG') {
          lastViewerPongRef.current = Date.now();
          setViewerConnected(true);
        }
      }
    });

    syncChannelRef.current = channel;
    if (isStandaloneViewer) {
      channel.post({ type: 'REQUEST_SYNC' });
    }

    let pingInterval: number | undefined;
    if (!isStandaloneViewer) {
      pingInterval = window.setInterval(() => {
        channel.post({ type: 'VIEWER_PING' });
        if (Date.now() - lastViewerPongRef.current > 4500) {
          setViewerConnected(false);
        }
      }, 2000);
    }

    return () => {
      if (pingInterval) window.clearInterval(pingInterval);
      channel.close();
      syncChannelRef.current = null;
    };
  }, [isStandaloneViewer]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const activePrize = useMemo(
    () => prizes.find((p) => p.id === activePrizeId) || prizes[0],
    [prizes, activePrizeId]
  );

  const activePool = useMemo(() => {
    const pid = activePrize?.poolId || pools[0]?.id || DEFAULT_POOL_ID;
    return pools.find((pl) => pl.id === pid) || pools[0];
  }, [activePrize, pools]);

  const activePoolParticipants = useMemo(() => {
    const targetPoolId = activePool?.id || DEFAULT_POOL_ID;
    return participants.filter((p) => (p.poolId || DEFAULT_POOL_ID) === targetPoolId);
  }, [participants, activePool]);

  const getExcludedIds = useCallback(
    (records: DrawRecord[]) =>
      getExcludedParticipantIds(records, {
        maxWinsPerParticipant: settings.maxWinsPerParticipant,
        excludePreviousWinners: settings.excludePreviousWinners,
        allowForfeitedToRedraw: settings.allowForfeitedToRedraw,
      }),
    [
      settings.maxWinsPerParticipant,
      settings.excludePreviousWinners,
      settings.allowForfeitedToRedraw,
    ]
  );

  const eligibleParticipants = useMemo(() => {
    const excluded = getExcludedIds(history);
    return activePoolParticipants.filter((p) => !excluded.has(p.id));
  }, [activePoolParticipants, history, getExcludedIds]);

  const nextAvailablePrize = useMemo(() => {
    if (prizes.length <= 1) return undefined;
    const currentIdx = prizes.findIndex((p) => p.id === activePrizeId);
    for (let offset = 1; offset < prizes.length; offset++) {
      const candidate = prizes[(currentIdx + offset) % prizes.length];
      if (candidate && candidate.remainingQuota > 0) {
        return candidate;
      }
    }
    return undefined;
  }, [prizes, activePrizeId]);

  const handleNextPrize = useCallback(() => {
    if (isDrawing || countdownValue !== null) return;
    if (!nextAvailablePrize) return;
    setActivePrizeId(nextAvailablePrize.id);
    setLastDrawnIds([]);
    setStageWinnerDisplayMode('latest');
  }, [isDrawing, countdownValue, nextAvailablePrize]);

  const startDrawWithPool = useCallback(
    (poolOverride?: Participant[], prizeOverride?: Prize, countOverride?: number) => {
      if (isDrawing || countdownValue !== null) return;
      const prize = prizeOverride || activePrize;
      const pool = poolOverride || eligibleParticipants;

      if (!prize || prize.remainingQuota <= 0 || pool.length === 0) return;

      const requestedCount = countOverride ?? drawCount;
      const actualCount = Math.min(requestedCount, prize.remainingQuota, pool.length);
      if (actualCount <= 0) return;

      const { winners: chosen, consumedPresetIds } = selectDrawWinners(
        pool,
        actualCount,
        prize.presetWinnerIds
      );
      pendingPrizeIdRef.current = prize.id;
      pendingConsumedPresetsRef.current =
        consumedPresetIds.length > 0 ? { prizeId: prize.id, ids: consumedPresetIds } : null;
      setPendingForfeitReplByPrize((prev) => ({ ...prev, [prize.id]: 0 }));

      const launchNow = () => {
        setCountdownValue(null);
        if (!isStandaloneViewer) {
          syncChannelRef.current?.post({ type: 'COUNTDOWN', payload: { value: null } });
        }
        setIsDrawing(true);
        setLastDrawnIds([]);
        setStageWinnerDisplayMode('latest');

        const reqId = Date.now();
        if (!isStandaloneViewer) {
          syncChannelRef.current?.post({
            type: 'START_DRAW',
            payload: {
              reqId,
              winners: chosen,
              drawMode,
              drawDuration,
              prizeId: prize.id,
            },
          });
        }
        if (drawMode === 'slot') {
          setSlotSpinRequest({ id: reqId, winners: chosen, durationMs: drawDuration });
        } else {
          setWheelSpinRequest({ id: reqId, winners: chosen, durationMs: drawDuration });
        }
      };

      if (settings.enableCountdown && !poolOverride) {
        let step = 3;
        setCountdownValue(step);
        soundEngine.playCountdownBeep(step);
        syncChannelRef.current?.post({ type: 'COUNTDOWN', payload: { value: step } });

        const tickCountdown = () => {
          step -= 1;
          if (step >= 1) {
            setCountdownValue(step);
            soundEngine.playCountdownBeep(step);
            syncChannelRef.current?.post({ type: 'COUNTDOWN', payload: { value: step } });
            countdownTimerRef.current = window.setTimeout(tickCountdown, 750);
          } else {
            soundEngine.playCountdownBeep(0);
            launchNow();
          }
        };

        countdownTimerRef.current = window.setTimeout(tickCountdown, 750);
      } else {
        launchNow();
      }
    },
    [
      isDrawing,
      countdownValue,
      activePrize,
      eligibleParticipants,
      drawCount,
      drawMode,
      drawDuration,
      isStandaloneViewer,
      settings.enableCountdown,
    ]
  );

  const handleDrawAnimationComplete = useCallback(
    (winners: Participant[]) => {
      if (isStandaloneViewer) {
        setSlotSpinRequest(null);
        setWheelSpinRequest(null);
        setIsDrawing(false);
        return;
      }
      const targetPrizeId = pendingPrizeIdRef.current;
      const targetPrize = prizes.find((p) => p.id === targetPrizeId) || activePrize;
      const nowStr = formatTimeHHMMSS();

      const newRecords: DrawRecord[] = winners.map((winner, idx) => ({
        id: `rec-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        sequence: history.length + idx + 1,
        timestamp: nowStr,
        participantId: winner.id,
        participantName: winner.name,
        participantInfo: winner.info,
        prizeId: targetPrize?.id || '',
        prizeName: formatPrizeDisplayName(targetPrize),
        status: 'Sah',
      }));

      setHistory((prev) => [...prev, ...newRecords]);
      setLastDrawnIds(newRecords.map((r) => r.id));
      setStageWinnerDisplayMode('latest');

      if (targetPrize) {
        const consumedInfo = pendingConsumedPresetsRef.current;
        const consumedSet =
          consumedInfo && consumedInfo.prizeId === targetPrize.id
            ? new Set(consumedInfo.ids)
            : null;
        pendingConsumedPresetsRef.current = null;

        setPrizes((prev) =>
          prev.map((p) => {
            if (p.id !== targetPrize.id) return p;
            const nextPresets =
              consumedSet && p.presetWinnerIds
                ? p.presetWinnerIds.filter((pid) => !consumedSet.has(pid))
                : p.presetWinnerIds;
            return {
              ...p,
              remainingQuota: Math.max(0, p.remainingQuota - winners.length),
              presetWinnerIds: nextPresets && nextPresets.length > 0 ? nextPresets : undefined,
            };
          })
        );
      }

      setSlotSpinRequest(null);
      setWheelSpinRequest(null);
      setIsDrawing(false);
    },
    [prizes, activePrize, history.length, isStandaloneViewer]
  );

  const handleForfeitAndRedraw = useCallback(
    (recordIds?: string[]) => {
      if (isDrawing || countdownValue !== null) return;
      const targetIds = recordIds && recordIds.length > 0 ? recordIds : lastDrawnIds;
      if (targetIds.length === 0) return;

      const recordsToForfeit = history.filter(
        (r) => targetIds.includes(r.id) && r.status === 'Sah'
      );
      if (recordsToForfeit.length === 0) return;

      soundEngine.playForfeit();

      const nextHistory = history.map((r) =>
        targetIds.includes(r.id) && r.status === 'Sah'
          ? { ...r, status: 'Hangus' as const }
          : r
      );
      setHistory(nextHistory);

      const quotaRestoreByPrize: Record<string, number> = {};
      recordsToForfeit.forEach((r) => {
        quotaRestoreByPrize[r.prizeId] = (quotaRestoreByPrize[r.prizeId] || 0) + 1;
      });

      const nextPrizes = prizes.map((p) => {
        const restore = quotaRestoreByPrize[p.id] || 0;
        if (restore === 0) return p;
        return {
          ...p,
          remainingQuota: Math.min(p.totalQuota, p.remainingQuota + restore),
        };
      });
      setPrizes(nextPrizes);

      if (recordIds && recordIds.length > 0) {
        // Individual forfeit: queue replacement slot(s) for "Kocok Lagi"
        setPendingForfeitReplByPrize((prev) => {
          const next = { ...prev };
          Object.entries(quotaRestoreByPrize).forEach(([pid, cnt]) => {
            next[pid] = (next[pid] || 0) + cnt;
          });
          return next;
        });
      } else {
        // Batch "Hanguskan & Undi Ulang": redraw exact count of forfeited winners in this batch
        const forfeitedPrizeId = recordsToForfeit[0]?.prizeId || activePrizeId;
        setActivePrizeId(forfeitedPrizeId);
        const prizeForRedraw =
          nextPrizes.find((p) => p.id === forfeitedPrizeId) || nextPrizes[0];
        const targetPoolId = prizeForRedraw?.poolId || pools[0]?.id || DEFAULT_POOL_ID;
        const excluded = getExcludedIds(nextHistory);
        const nextEligible = participants.filter(
          (p) => (p.poolId || DEFAULT_POOL_ID) === targetPoolId && !excluded.has(p.id)
        );

        window.setTimeout(() => {
          startDrawWithPool(nextEligible, prizeForRedraw, recordsToForfeit.length);
        }, 120);
      }
    },
    [
      isDrawing,
      countdownValue,
      lastDrawnIds,
      history,
      prizes,
      activePrizeId,
      pools,
      participants,
      getExcludedIds,
      startDrawWithPool,
    ]
  );

  const kocokLagiCount = useMemo(() => {
    if (!activePrize || activePrize.remainingQuota <= 0 || eligibleParticipants.length === 0) {
      return 0;
    }
    const pendingRepl = pendingForfeitReplByPrize[activePrize.id] || 0;
    const requested = pendingRepl > 0 ? pendingRepl : drawCount;
    return Math.min(requested, activePrize.remainingQuota, eligibleParticipants.length);
  }, [activePrize, eligibleParticipants.length, pendingForfeitReplByPrize, drawCount]);

  const handleKocokLagi = useCallback(() => {
    if (kocokLagiCount <= 0) return;
    startDrawWithPool(undefined, undefined, kocokLagiCount);
  }, [kocokLagiCount, startDrawWithPool]);

  const handleChangeWinnerZoom = (scale: number) => {
    if (!activePrize) return;
    setPrizes((prev) =>
      prev.map((p) => (p.id === activePrize.id ? { ...p, winnerZoomScale: scale } : p))
    );
  };

  // Keyboard shortcuts: Space (draw), R (Kocok Lagi), F (fullscreen), O (Pengaturan), H (Riwayat), V (Penonton), W (Recap)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) return;

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (isStandaloneViewer) return;

      if (e.key === '?') {
        e.preventDefault();
        setIsHelpOpen((prev) => !prev);
        return;
      }

      if (e.code === 'Space') {
        if (!isSettingsOpen && !isRecapOpen && !isHelpOpen) {
          e.preventDefault();
          startDrawWithPool();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (!isSettingsOpen && !isRecapOpen && !isHelpOpen && kocokLagiCount > 0) {
          e.preventDefault();
          handleKocokLagi();
        }
      } else if (e.key === 'a' || e.key === 'A') {
        if (!isSettingsOpen && !isRecapOpen && !isHelpOpen) {
          e.preventDefault();
          setStageWinnerDisplayMode((prev) => (prev === 'all' ? 'latest' : 'all'));
        }
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        setIsSettingsOpen((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setIsHistoryOpen((prev) => !prev);
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setIsViewerPreview((prev) => !prev);
      } else if (e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setIsRecapOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isSettingsOpen,
    isRecapOpen,
    isHelpOpen,
    isStandaloneViewer,
    kocokLagiCount,
    handleKocokLagi,
    startDrawWithPool,
    toggleFullscreen,
  ]);

  const lastDrawnRecords = useMemo(
    () => history.filter((h) => lastDrawnIds.includes(h.id)),
    [history, lastDrawnIds]
  );

  const handleUpdateSettings = (patch: Partial<EventSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  // Pool handlers
  const handleCreatePool = (name: string): string => {
    const newPool: ParticipantPool = {
      id: `pool-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name,
    };
    setPools((prev) => [...prev, newPool]);
    return newPool.id;
  };

  const handleRenamePool = (poolId: string, name: string) => {
    setPools((prev) => prev.map((pl) => (pl.id === poolId ? { ...pl, name } : pl)));
  };

  const handleDeletePool = (poolId: string) => {
    const fallbackPoolId = pools[0]?.id || DEFAULT_POOL_ID;
    setPools((prev) => prev.filter((pl) => pl.id !== poolId));
    setParticipants((prev) => prev.filter((p) => p.poolId !== poolId));
    setPrizes((prev) =>
      prev.map((pr) => (pr.poolId === poolId ? { ...pr, poolId: fallbackPoolId } : pr))
    );
  };

  // Participant handlers
  const handleAddParticipants = (newList: Participant[], replacePoolId?: string) => {
    setParticipants((prev) => {
      if (replacePoolId) {
        const others = prev.filter((p) => (p.poolId || DEFAULT_POOL_ID) !== replacePoolId);
        return [...others, ...newList];
      }
      return [...prev, ...newList];
    });
  };

  const handleUpdateParticipant = (id: string, name: string, info: string) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name, info } : p))
    );
  };

  const handleDeleteParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleDeleteParticipantsBulk = (ids: string[]) => {
    const idSet = new Set(ids);
    setParticipants((prev) => prev.filter((p) => !idSet.has(p.id)));
  };

  const handleClearPoolParticipants = (poolId: string) => {
    setParticipants((prev) =>
      prev.filter((p) => (p.poolId || DEFAULT_POOL_ID) !== poolId)
    );
  };

  // Prize handlers
  const handleAddPrize = (prize: Omit<Prize, 'id'>) => {
    const newPrize: Prize = {
      ...prize,
      id: `prize-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setPrizes((prev) => [...prev, newPrize]);
    setActivePrizeId(newPrize.id);
    setLastDrawnIds([]);
  };

  const handleUpdatePrize = (
    id: string,
    patch: Partial<Pick<Prize, 'category' | 'name' | 'poolId' | 'presetWinnerIds'>>
  ) => {
    setPrizes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleMovePrize = (id: string, direction: 'up' | 'down') => {
    setPrizes((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const handleReorderPrizes = (fromIndex: number, toIndex: number) => {
    setPrizes((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleUpdatePrizeQuota = (id: string, totalQuota: number) => {
    setPrizes((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const used = Math.max(0, p.totalQuota - p.remainingQuota);
        return {
          ...p,
          totalQuota,
          remainingQuota: Math.max(0, totalQuota - used),
        };
      })
    );
  };

  const handleUpdatePrizeImage = (id: string, imageUrl?: string) => {
    setPrizes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, imageUrl } : p))
    );
  };

  const handleRefillPrizeQuota = (id: string) => {
    setPrizes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, remainingQuota: p.totalQuota } : p))
    );
  };

  const handleDeletePrize = (id: string) => {
    setPrizes((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePrizeId === id) {
        setActivePrizeId(next[0]?.id || '');
      }
      return next;
    });
  };

  const handleEmptyReset = () => {
    clearStoredState();
    setPools(DEFAULT_POOLS);
    setParticipants([]);
    setPrizes([]);
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
    setActivePrizeId('');
    setLastDrawnIds([]);
    setStageWinnerDisplayMode('latest');
    setSlotSpinRequest(null);
    setWheelSpinRequest(null);
    setIsRecapOpen(false);
    setRecapFilterPrizeId('all');
    setPendingForfeitReplByPrize({});
  };

  const handleSendDummyData = () => {
    setPools(DEFAULT_POOLS);
    setParticipants(SAMPLE_PARTICIPANTS);
    setPrizes(SAMPLE_PRIZES);
    setHistory([]);
    setActivePrizeId(SAMPLE_PRIZES[0].id);
    setLastDrawnIds([]);
    setStageWinnerDisplayMode('latest');
    setSlotSpinRequest(null);
    setWheelSpinRequest(null);
    setIsRecapOpen(false);
    setRecapFilterPrizeId('all');
    setPendingForfeitReplByPrize({});
  };

  const handleRestoreBackup = (restored: PersistedState) => {
    setPools(restored.pools);
    setParticipants(restored.participants);
    setPrizes(restored.prizes);
    setHistory(restored.history);
    setSettings(restored.settings);
    setActivePrizeId(restored.activePrizeId);
    setLastDrawnIds([]);
    setStageWinnerDisplayMode('latest');
    setSlotSpinRequest(null);
    setWheelSpinRequest(null);
    setIsRecapOpen(false);
    setRecapFilterPrizeId('all');
    setPendingForfeitReplByPrize({});
  };

  const effectiveViewerMode = isStandaloneViewer || isViewerPreview;

  const handleOpenViewerWindow = () => {
    const url = `${window.location.origin}${window.location.pathname}?view=stage`;
    window.open(url, 'lumadraw_viewer', 'width=1280,height=720');
  };

  return (
    <div
      style={{ ...themeStyle, color: 'var(--ld-text-main)' }}
      data-theme-tone={effectiveIsLight ? 'light' : 'dark'}
      className="bg-ballroom flex h-screen w-screen overflow-hidden transition-colors duration-300"
    >
      {storageWarning && !effectiveViewerMode && (
        <div className="fixed bottom-4 left-4 z-50 rounded-xl border border-amber-400/70 bg-amber-950/90 px-3.5 py-2 text-xs font-semibold text-amber-100 shadow-xl">
          Penyimpanan browser hampir penuh — gunakan Backup .json &amp; perkecil ukuran gambar.
        </div>
      )}

      {effectiveViewerMode ? (
        <StageDisplay
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          prizes={prizes}
          activePrizeId={activePrizeId}
          activePoolName={activePool?.name}
          onSelectPrize={(id) => {
            setActivePrizeId(id);
            setLastDrawnIds([]);
            setStageWinnerDisplayMode('latest');
          }}
          onNextPrize={handleNextPrize}
          hasNextAvailablePrize={Boolean(nextAvailablePrize)}
          eligibleParticipants={eligibleParticipants}
          totalPoolParticipants={activePoolParticipants.length}
          history={history}
          drawMode={drawMode}
          onChangeDrawMode={(mode) => {
            setSlotSpinRequest(null);
            setWheelSpinRequest(null);
            setDrawMode(mode);
          }}
          drawDuration={drawDuration}
          onChangeDrawDuration={setDrawDuration}
          drawCount={drawCount}
          onChangeDrawCount={setDrawCount}
          isDrawing={isDrawing}
          countdownValue={countdownValue}
          onStartDraw={() => startDrawWithPool()}
          slotSpinRequest={slotSpinRequest}
          wheelSpinRequest={wheelSpinRequest}
          onDrawAnimationComplete={handleDrawAnimationComplete}
          lastDrawnRecords={lastDrawnRecords}
          stageWinnerDisplayMode={stageWinnerDisplayMode}
          onChangeStageWinnerDisplayMode={setStageWinnerDisplayMode}
          kocokLagiCount={kocokLagiCount}
          onKocokLagi={handleKocokLagi}
          onChangeWinnerZoom={handleChangeWinnerZoom}
          onForfeitAndRedraw={handleForfeitAndRedraw}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onToggleSettings={() => setIsSettingsOpen((prev) => !prev)}
          onToggleHistory={() => setIsHistoryOpen((prev) => !prev)}
          isHistoryOpen={isHistoryOpen}
          isRecapOpen={isRecapOpen}
          recapFilterPrizeId={recapFilterPrizeId}
          onToggleRecap={() => setIsRecapOpen((prev) => !prev)}
          onChangeRecapFilter={setRecapFilterPrizeId}
          isViewerMode={true}
          isStandaloneViewer={isStandaloneViewer}
          viewerConnected={viewerConnected}
          onToggleViewerPreview={() => setIsViewerPreview((prev) => !prev)}
          onOpenViewerWindow={handleOpenViewerWindow}
          onOpenHelp={() => setIsHelpOpen(true)}
        />
      ) : (
        <Suspense fallback={null}>
          <OperatorConsole
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            prizes={prizes}
            activePrizeId={activePrizeId}
            activePoolName={activePool?.name}
            onSelectPrize={(id) => {
              setActivePrizeId(id);
              setLastDrawnIds([]);
              setStageWinnerDisplayMode('latest');
            }}
            onNextPrize={handleNextPrize}
            hasNextAvailablePrize={Boolean(nextAvailablePrize)}
            eligibleParticipants={eligibleParticipants}
            totalPoolParticipants={activePoolParticipants.length}
            history={history}
            drawMode={drawMode}
            onChangeDrawMode={(mode) => {
              setSlotSpinRequest(null);
              setWheelSpinRequest(null);
              setDrawMode(mode);
            }}
            drawDuration={drawDuration}
            onChangeDrawDuration={setDrawDuration}
            drawCount={drawCount}
            onChangeDrawCount={setDrawCount}
            isDrawing={isDrawing}
            countdownValue={countdownValue}
            onStartDraw={() => startDrawWithPool()}
            slotSpinRequest={slotSpinRequest}
            wheelSpinRequest={wheelSpinRequest}
            onDrawAnimationComplete={handleDrawAnimationComplete}
            lastDrawnRecords={lastDrawnRecords}
            stageWinnerDisplayMode={stageWinnerDisplayMode}
            onChangeStageWinnerDisplayMode={setStageWinnerDisplayMode}
            kocokLagiCount={kocokLagiCount}
            onKocokLagi={handleKocokLagi}
            onChangeWinnerZoom={handleChangeWinnerZoom}
            onForfeitAndRedraw={handleForfeitAndRedraw}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onToggleSettings={() => setIsSettingsOpen((prev) => !prev)}
            onToggleHistory={() => setIsHistoryOpen((prev) => !prev)}
            isHistoryOpen={isHistoryOpen}
            isRecapOpen={isRecapOpen}
            recapFilterPrizeId={recapFilterPrizeId}
            onToggleRecap={() => setIsRecapOpen((prev) => !prev)}
            onChangeRecapFilter={setRecapFilterPrizeId}
            viewerConnected={viewerConnected}
            onToggleViewerPreview={() => setIsViewerPreview((prev) => !prev)}
            onOpenViewerWindow={handleOpenViewerWindow}
            onOpenHelp={() => setIsHelpOpen(true)}
          />
        </Suspense>
      )}

      {!isFullscreen && !effectiveViewerMode && isHistoryOpen && (
        <Suspense fallback={null}>
          <HistoryPanel
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            history={history}
            eventTitle={settings.title}
            onForfeitRecord={(recordId) => handleForfeitAndRedraw([recordId])}
          />
        </Suspense>
      )}

      {!isStandaloneViewer && isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            pools={pools}
            onCreatePool={handleCreatePool}
            onRenamePool={handleRenamePool}
            onDeletePool={handleDeletePool}
            participants={participants}
            onAddParticipants={handleAddParticipants}
            onUpdateParticipant={handleUpdateParticipant}
            onDeleteParticipant={handleDeleteParticipant}
            onDeleteParticipantsBulk={handleDeleteParticipantsBulk}
            onClearPoolParticipants={handleClearPoolParticipants}
            prizes={prizes}
            onAddPrize={handleAddPrize}
            onUpdatePrize={handleUpdatePrize}
            onUpdatePrizeQuota={handleUpdatePrizeQuota}
            onUpdatePrizeImage={handleUpdatePrizeImage}
            onMovePrize={handleMovePrize}
            onReorderPrizes={handleReorderPrizes}
            onRefillPrizeQuota={handleRefillPrizeQuota}
            onDeletePrize={handleDeletePrize}
            settings={settings}
            history={history}
            activePrizeId={activePrizeId}
            onUpdateSettings={handleUpdateSettings}
            onRestoreBackup={handleRestoreBackup}
            onResetEmpty={handleEmptyReset}
            onSendDummyData={handleSendDummyData}
          />
        </Suspense>
      )}

      {!isStandaloneViewer && isHelpOpen && (
        <Suspense fallback={null}>
          <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
