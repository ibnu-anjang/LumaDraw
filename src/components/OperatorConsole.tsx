import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Disc,
  ExternalLink,
  Eye,
  HelpCircle,
  History,
  ListChecks,
  Maximize2,
  Minimize2,
  Monitor,
  Pencil,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DrawCount,
  DrawDuration,
  DrawMode,
  DrawRecord,
  EventSettings,
  Participant,
  Prize,
  StageWinnerDisplayMode,
} from '../types';
import { DrawCountSelector } from './DrawCountSelector';
import { SlotSpinRequest } from './SlotDrum';
import { WheelSpinRequest } from './SpinWheel';
import { StageDisplay } from './StageDisplay';

const WinnerRecapModal = lazy(() =>
  import('./WinnerRecapModal').then((m) => ({ default: m.WinnerRecapModal }))
);

interface OperatorConsoleProps {
  settings: EventSettings;
  onUpdateSettings: (patch: Partial<EventSettings>) => void;
  prizes: Prize[];
  activePrizeId: string;
  activePoolName?: string;
  onSelectPrize: (prizeId: string) => void;
  onNextPrize: () => void;
  hasNextAvailablePrize: boolean;
  eligibleParticipants: Participant[];
  totalPoolParticipants: number;
  history: DrawRecord[];
  drawMode: DrawMode;
  onChangeDrawMode: (mode: DrawMode) => void;
  drawDuration: DrawDuration;
  onChangeDrawDuration: (duration: DrawDuration) => void;
  drawCount: DrawCount;
  onChangeDrawCount: (count: DrawCount) => void;
  isDrawing: boolean;
  countdownValue: number | null;
  onStartDraw: () => void;
  slotSpinRequest: SlotSpinRequest | null;
  wheelSpinRequest: WheelSpinRequest | null;
  onDrawAnimationComplete: (winners: Participant[]) => void;
  lastDrawnRecords: DrawRecord[];
  stageWinnerDisplayMode: StageWinnerDisplayMode;
  onChangeStageWinnerDisplayMode: (mode: StageWinnerDisplayMode) => void;
  kocokLagiCount: number;
  onKocokLagi: () => void;
  onChangeWinnerZoom: (scale: number) => void;
  onForfeitAndRedraw: (recordIds?: string[]) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleSettings: () => void;
  onToggleHistory: () => void;
  isHistoryOpen: boolean;
  isRecapOpen: boolean;
  recapFilterPrizeId: string;
  onToggleRecap: () => void;
  onChangeRecapFilter: (prizeId: string) => void;
  viewerConnected: boolean;
  onToggleViewerPreview: () => void;
  onOpenViewerWindow: () => void;
  onOpenHelp: () => void;
}

export function OperatorConsole({
  settings,
  onUpdateSettings,
  prizes,
  activePrizeId,
  activePoolName,
  onSelectPrize,
  onNextPrize,
  hasNextAvailablePrize,
  eligibleParticipants,
  totalPoolParticipants,
  history,
  drawMode,
  onChangeDrawMode,
  drawDuration,
  onChangeDrawDuration,
  drawCount,
  onChangeDrawCount,
  isDrawing,
  countdownValue,
  onStartDraw,
  slotSpinRequest,
  wheelSpinRequest,
  onDrawAnimationComplete,
  lastDrawnRecords,
  stageWinnerDisplayMode,
  onChangeStageWinnerDisplayMode,
  kocokLagiCount,
  onKocokLagi,
  onChangeWinnerZoom,
  onForfeitAndRedraw,
  isFullscreen,
  onToggleFullscreen,
  onToggleSettings,
  onToggleHistory,
  isHistoryOpen,
  isRecapOpen,
  recapFilterPrizeId,
  onToggleRecap,
  onChangeRecapFilter,
  viewerConnected,
  onToggleViewerPreview,
  onOpenViewerWindow,
  onOpenHelp,
}: OperatorConsoleProps) {
  const monitorContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(0.5);
  const [editingHeader, setEditingHeader] = useState(false);
  const [titleDraft, setTitleDraft] = useState(settings.title);
  const [subtitleDraft, setSubtitleDraft] = useState(settings.subtitle);

  useEffect(() => {
    setTitleDraft(settings.title);
    setSubtitleDraft(settings.subtitle);
  }, [settings.title, settings.subtitle]);

  // Measure available 16:9 box so the 1280x720 live Viewer preview always fits cleanly
  useEffect(() => {
    const el = monitorContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const s = Math.min(rect.width / 1280, rect.height / 720);
      setPreviewScale(Math.max(0.2, Math.min(1, s)));
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  const activePrize = prizes.find((p) => p.id === activePrizeId) || prizes[0];
  const isBusy = isDrawing || countdownValue !== null;
  const canDraw =
    !isBusy &&
    Boolean(activePrize) &&
    activePrize.remainingQuota > 0 &&
    eligibleParticipants.length > 0;

  const validHistory = history.filter((h) => h.status === 'Sah');
  const activePrizeWinners = activePrize
    ? validHistory.filter((h) => h.prizeId === activePrize.id)
    : [];
  const validLastRecords = lastDrawnRecords.filter((r) => r.status === 'Sah');

  const stageWinnerCards: DrawRecord[] = (() => {
    if (stageWinnerDisplayMode === 'all' && activePrizeWinners.length > 0) {
      return activePrizeWinners;
    }
    if (validLastRecords.length > 0) {
      return validLastRecords;
    }
    if (lastDrawnRecords.length > 0 && activePrizeWinners.length === 0) {
      return lastDrawnRecords;
    }
    return activePrizeWinners;
  })();

  const winnerZoom = activePrize?.winnerZoomScale ?? 1;

  const canShowAllToggle =
    !isBusy &&
    activePrizeWinners.length > 1 &&
    (stageWinnerDisplayMode === 'latest'
      ? activePrizeWinners.length > validLastRecords.length
      : validLastRecords.length > 0 && validLastRecords.length < activePrizeWinners.length);

  const saveHeader = () => {
    onUpdateSettings({
      title: titleDraft.trim() || 'GOLF & GALA LUCKY DRAW',
      subtitle: subtitleDraft.trim() || 'Grand Ballroom Event',
    });
    setEditingHeader(false);
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
      {/* Winner Recap Modal for Operator */}
      {isRecapOpen && (
        <Suspense fallback={null}>
          <WinnerRecapModal
            isOpen={isRecapOpen}
            filterPrizeId={recapFilterPrizeId}
            onChangeFilterPrizeId={onChangeRecapFilter}
            onClose={onToggleRecap}
            history={history}
            prizes={prizes}
            showForfeited={settings.showForfeitedInViewer}
            isViewerMode={false}
          />
        </Suspense>
      )}

      {/* FIXED TOP OPERATOR HEADER */}
      <header
        className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/25 px-4 py-2.5 backdrop-blur-md"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border bg-black/30 p-0.5"
            style={{ borderColor: 'var(--ld-card-border)' }}
          >
            <img
              src={settings.eventLogoUrl || `${import.meta.env.BASE_URL}lumadrawlogo.png`}
              alt="Logo"
              className="h-full w-full object-contain"
            />
          </div>

          {editingHeader ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveHeader()}
                className="rounded-lg border px-2.5 py-1 text-xs font-bold outline-none"
                style={{
                  backgroundColor: 'var(--ld-input-bg)',
                  borderColor: 'var(--ld-accent)',
                  color: 'var(--ld-accent-bright)',
                }}
                autoFocus
              />
              <input
                type="text"
                value={subtitleDraft}
                onChange={(e) => setSubtitleDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveHeader()}
                className="rounded-lg border border-white/20 px-2.5 py-1 text-xs text-white outline-none"
                style={{ backgroundColor: 'var(--ld-input-bg)' }}
              />
              <button
                type="button"
                onClick={saveHeader}
                className="rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--ld-accent)',
                  color: 'var(--ld-accent-contrast)',
                }}
              >
                Simpan
              </button>
            </div>
          ) : (
            <div
              onClick={() => setEditingHeader(true)}
              className="group min-w-0 cursor-pointer"
              title="Klik untuk ubah judul acara"
            >
              <div className="flex items-center gap-1.5">
                <h1 className="truncate font-display text-lg font-bold tracking-wide text-champagne sm:text-xl">
                  {settings.title}
                </h1>
                <Pencil
                  className="h-3.5 w-3.5 shrink-0 opacity-0 transition group-hover:opacity-100"
                  style={{ color: 'var(--ld-accent)' }}
                />
              </div>
              <p
                className="truncate text-[11px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--ld-text-muted)' }}
              >
                Console Operator • {settings.subtitle}
              </p>
            </div>
          )}
        </div>

        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="flex items-center gap-1 rounded-xl border bg-black/25 p-1"
            style={{ borderColor: 'var(--ld-card-border)' }}
          >
            <button
              type="button"
              onClick={onOpenViewerWindow}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewerConnected
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                  : 'hover:brightness-110'
              }`}
              style={
                !viewerConnected
                  ? {
                      backgroundColor: 'var(--ld-accent-soft)',
                      borderColor: 'var(--ld-card-border)',
                      color: 'var(--ld-accent-bright)',
                    }
                  : undefined
              }
              title="Buka jendela Layar Viewer bersih untuk Proyektor / Extended Display"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  viewerConnected ? 'bg-emerald-400 animate-pulse' : 'bg-current opacity-55'
                }`}
              />
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{viewerConnected ? 'Viewer Aktif' : 'Layar Viewer'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleViewerPreview}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10 transition cursor-pointer"
              title="Tampilkan layar ini sebagai Layar Penonton (V)"
            >
              <Eye className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
              <span className="hidden sm:inline">Penonton</span>
              <kbd className="hidden rounded bg-black/40 px-1 text-[10px] sm:inline" style={{ color: 'var(--ld-accent)' }}>
                V
              </kbd>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleRecap}
            className="flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer"
            style={{
              backgroundColor: isRecapOpen ? 'var(--ld-accent)' : 'var(--ld-card-bg)',
              borderColor: isRecapOpen ? 'var(--ld-accent)' : 'var(--ld-card-border)',
              color: isRecapOpen ? 'var(--ld-accent-contrast)' : 'var(--ld-accent-bright)',
            }}
            title="Recap Pemenang (W)"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Pemenang</span>
            <kbd className="hidden rounded bg-black/30 px-1 text-[10px] sm:inline">W</kbd>
          </button>

          <button
            type="button"
            onClick={onToggleSettings}
            className="flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
              color: 'var(--ld-accent-bright)',
            }}
            title="Pengaturan Acara, Peserta & Hadiah (O)"
          >
            <Settings className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
            <span>Pengaturan</span>
            <kbd className="hidden rounded bg-black/40 px-1 text-[10px] sm:inline" style={{ color: 'var(--ld-accent)' }}>
              O
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleHistory}
            className="flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer"
            style={{
              backgroundColor: isHistoryOpen ? 'var(--ld-card-bg-elevated)' : 'var(--ld-card-bg)',
              borderColor: isHistoryOpen ? 'var(--ld-accent)' : 'var(--ld-border-sub)',
              color: isHistoryOpen ? 'var(--ld-accent-bright)' : 'var(--ld-text-main)',
            }}
            title="Riwayat Pemenang (H)"
          >
            <History className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
            <span className="hidden sm:inline">Riwayat</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ soundMuted: !settings.soundMuted })}
            className="rounded-xl border border-white/20 p-1.5 text-white/90 hover:bg-white/10 cursor-pointer"
            style={{ backgroundColor: 'var(--ld-card-bg)' }}
            title={settings.soundMuted ? 'Aktifkan Suara' : 'Bisukan Suara'}
          >
            {settings.soundMuted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="flex items-center gap-1.5 rounded-xl border border-white/20 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10 transition cursor-pointer"
            style={{ backgroundColor: 'var(--ld-card-bg)' }}
            title="Panduan & Informasi Aplikasi (?)"
          >
            <HelpCircle className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
            <span className="hidden md:inline">Panduan</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="rounded-xl border border-white/20 p-1.5 text-white/90 hover:bg-white/10 cursor-pointer"
            style={{ backgroundColor: 'var(--ld-card-bg)' }}
            title="Fullscreen (F)"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
            ) : (
              <Maximize2 className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
            )}
          </button>
        </div>
      </header>

      {/* MAIN FIT-TO-SCREEN OPERATOR WORKSPACE */}
      <div className="flex-1 min-h-0 grid grid-cols-1 gap-3 p-3 sm:p-4 lg:grid-cols-12 overflow-hidden">
        {/* LEFT/CENTER: LIVE 16:9 VIEWER MONITOR + DRAW BAR */}
        <div className="lg:col-span-7 xl:col-span-8 flex h-full min-h-0 flex-col gap-3 overflow-hidden">
          {/* Monitor Header */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Monitor className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
              <span className="tracking-wider uppercase" style={{ color: 'var(--ld-accent-bright)' }}>
                Live Preview Layar Viewer (16:9)
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  isBusy
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40 animate-pulse'
                    : stageWinnerCards.length > 0
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'bg-white/10 text-white/70'
                }`}
              >
                {isBusy
                  ? 'Mengundi...'
                  : stageWinnerCards.length > 0
                  ? 'Pemenang Tampil'
                  : 'Standby'}
              </span>
            </div>

            {/* Live Zoom Control for Winner Name Size */}
            <div
              className="inline-flex items-center gap-1 rounded-xl border bg-black/35 px-2 py-0.5 text-xs"
              style={{ borderColor: 'var(--ld-card-border)' }}
              title="Atur ukuran nama pemenang di layar Viewer"
            >
              <span className="text-[10px] text-white/60 mr-1">Zoom Nama:</span>
              <button
                type="button"
                onClick={() =>
                  onChangeWinnerZoom(Math.max(0.6, +(winnerZoom - 0.1).toFixed(2)))
                }
                className="rounded p-1 text-white/80 hover:bg-white/10 cursor-pointer"
                title="Perkecil Ukuran Nama (-)"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeWinnerZoom(1)}
                className="px-1.5 font-mono text-[11px] font-bold hover:text-white cursor-pointer"
                style={{ color: 'var(--ld-accent-bright)' }}
                title="Reset Ukuran ke 100%"
              >
                {Math.round(winnerZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeWinnerZoom(Math.min(1.8, +(winnerZoom + 0.1).toFixed(2)))
                }
                className="rounded p-1 text-white/80 hover:bg-white/10 cursor-pointer"
                title="Perbesar Ukuran Nama (+)"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scaled 16:9 Program Monitor Box */}
          <div
            ref={monitorContainerRef}
            className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-2xl border bg-black/45 p-2"
            style={{ borderColor: 'var(--ld-card-border)' }}
          >
            <div
              className="relative overflow-hidden rounded-xl border border-white/15 shadow-2xl"
              style={{
                width: `${1280 * previewScale}px`,
                height: `${720 * previewScale}px`,
              }}
            >
              <div
                style={{
                  width: '1280px',
                  height: '720px',
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <StageDisplay
                  settings={settings}
                  onUpdateSettings={onUpdateSettings}
                  prizes={prizes}
                  activePrizeId={activePrizeId}
                  activePoolName={activePoolName}
                  onSelectPrize={onSelectPrize}
                  onNextPrize={onNextPrize}
                  hasNextAvailablePrize={hasNextAvailablePrize}
                  eligibleParticipants={eligibleParticipants}
                  totalPoolParticipants={totalPoolParticipants}
                  history={history}
                  drawMode={drawMode}
                  onChangeDrawMode={onChangeDrawMode}
                  drawDuration={drawDuration}
                  onChangeDrawDuration={onChangeDrawDuration}
                  drawCount={drawCount}
                  onChangeDrawCount={onChangeDrawCount}
                  isDrawing={isDrawing}
                  countdownValue={countdownValue}
                  onStartDraw={onStartDraw}
                  slotSpinRequest={slotSpinRequest}
                  wheelSpinRequest={wheelSpinRequest}
                  onDrawAnimationComplete={onDrawAnimationComplete}
                  lastDrawnRecords={lastDrawnRecords}
                  stageWinnerDisplayMode={stageWinnerDisplayMode}
                  onChangeStageWinnerDisplayMode={onChangeStageWinnerDisplayMode}
                  kocokLagiCount={kocokLagiCount}
                  onKocokLagi={onKocokLagi}
                  onChangeWinnerZoom={onChangeWinnerZoom}
                  onForfeitAndRedraw={onForfeitAndRedraw}
                  isFullscreen={false}
                  onToggleFullscreen={onToggleFullscreen}
                  onToggleSettings={onToggleSettings}
                  onToggleHistory={onToggleHistory}
                  isHistoryOpen={isHistoryOpen}
                  isRecapOpen={isRecapOpen}
                  recapFilterPrizeId={recapFilterPrizeId}
                  onToggleRecap={onToggleRecap}
                  onChangeRecapFilter={onChangeRecapFilter}
                  isViewerMode={true}
                  isPreviewMonitor={true}
                  isStandaloneViewer={false}
                />
              </div>
            </div>
          </div>

          {/* COMPACT DRAW CONTROL BAR */}
          <div
            className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-2.5 shadow-xl"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              {/* Mode */}
              <div className="flex items-center rounded-xl bg-black/35 p-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onChangeDrawMode('slot')}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  style={
                    drawMode === 'slot'
                      ? { backgroundColor: 'var(--ld-accent)', color: 'var(--ld-accent-contrast)' }
                      : { color: 'var(--ld-text-main)' }
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Slot Drum</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onChangeDrawMode('wheel')}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  style={
                    drawMode === 'wheel'
                      ? { backgroundColor: 'var(--ld-accent)', color: 'var(--ld-accent-contrast)' }
                      : { color: 'var(--ld-text-main)' }
                  }
                >
                  <Disc className="h-3.5 w-3.5" />
                  <span>Spinning Wheel</span>
                </button>
              </div>

              {/* Duration */}
              <div className="flex items-center rounded-xl bg-black/35 p-1">
                {(
                  [
                    { label: '2.5s', value: 2500 },
                    { label: '4.5s', value: 4500 },
                    { label: '7.5s', value: 7500 },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isBusy}
                    onClick={() => onChangeDrawDuration(opt.value)}
                    className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                      drawDuration === opt.value ? 'bg-white/20' : 'text-white/70 hover:text-white'
                    }`}
                    style={
                      drawDuration === opt.value
                        ? { color: 'var(--ld-accent-bright)' }
                        : undefined
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Count */}
              <DrawCountSelector
                value={drawCount}
                disabled={isBusy}
                onChange={onChangeDrawCount}
                compact={true}
              />

              {/* 3-2-1 Toggle */}
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  onUpdateSettings({ enableCountdown: !settings.enableCountdown })
                }
                className="flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                style={
                  settings.enableCountdown
                    ? {
                        borderColor: 'var(--ld-accent)',
                        backgroundColor: 'var(--ld-accent-soft)',
                        color: 'var(--ld-accent-bright)',
                      }
                    : {
                        borderColor: 'var(--ld-border-sub)',
                        backgroundColor: 'var(--ld-surface-sub)',
                        color: 'var(--ld-text-muted)',
                      }
                }
                title="Hitung Mundur 3-2-1"
              >
                <Timer className="h-3.5 w-3.5" />
                <span>3-2-1</span>
              </button>
            </div>

            {/* Primary Draw CTA */}
            <button
              type="button"
              disabled={!canDraw}
              onClick={onStartDraw}
              className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold tracking-wide shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              style={{
                background:
                  'linear-gradient(to right, var(--ld-accent-bright), var(--ld-accent), var(--ld-accent))',
                color: 'var(--ld-accent-contrast)',
              }}
            >
              <Trophy className="h-4 w-4" />
              <span>
                {isBusy
                  ? 'MENGUNDI...'
                  : activePrize && activePrize.remainingQuota <= 0
                  ? 'KUOTA HABIS'
                  : eligibleParticipants.length === 0
                  ? 'PESERTA HABIS'
                  : `MULAI UNDIAN (${Math.min(drawCount, activePrize?.remainingQuota || 0, eligibleParticipants.length)}) [Space]`}
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT CONTROL DECK (Scrollable cleanly if needed on very short viewports) */}
        <div className="lg:col-span-5 xl:col-span-4 flex h-full min-h-0 flex-col gap-3 overflow-y-auto pr-0.5">
          {/* Card 1: Active Prize & Quota */}
          <div
            className="shrink-0 rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-bold tracking-widest uppercase"
                style={{ color: 'var(--ld-accent)' }}
              >
                Hadiah Aktif
              </span>
              {activePrize && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    activePrize.remainingQuota <= 0 ? 'bg-rose-600 text-white' : ''
                  }`}
                  style={
                    activePrize.remainingQuota > 0
                      ? {
                          backgroundColor: 'var(--ld-accent)',
                          color: 'var(--ld-accent-contrast)',
                        }
                      : undefined
                  }
                >
                  Sisa {activePrize.remainingQuota} / {activePrize.totalQuota}
                </span>
              )}
            </div>

            <select
              value={activePrizeId}
              onChange={(e) => onSelectPrize(e.target.value)}
              disabled={isBusy || prizes.length === 0}
              className="w-full rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold outline-none cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--ld-input-bg)',
                borderColor: 'var(--ld-card-border)',
                color: 'var(--ld-accent-bright)',
              }}
            >
              {prizes.length === 0 ? (
                <option value="" className="bg-slate-950 text-white">
                  Belum ada hadiah (Tambah di Pengaturan → Hadiah)
                </option>
              ) : (
                prizes.map((p) => {
                  const catPrefix = p.category.trim() ? `[${p.category.trim()}] ` : '';
                  return (
                    <option key={p.id} value={p.id} className="bg-slate-950 text-white">
                      {catPrefix}
                      {p.name} ({p.remainingQuota}/{p.totalQuota})
                    </option>
                  );
                })
              )}
            </select>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-white/85">
                <Users className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                <span>{activePoolName || 'Semua Peserta'}</span>
              </span>
              <span className="font-extrabold" style={{ color: 'var(--ld-accent-bright)' }}>
                {eligibleParticipants.length}{' '}
                <span className="font-normal opacity-60">/ {totalPoolParticipants} eligible</span>
              </span>
            </div>

            {hasNextAvailablePrize && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onNextPrize}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition hover:brightness-110 disabled:opacity-45 cursor-pointer"
                style={{
                  backgroundColor: 'var(--ld-accent)',
                  color: 'var(--ld-accent-contrast)',
                }}
              >
                <span>Lanjut ke Hadiah Berikutnya</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Card 2: Post-Draw Winner Verification & Quick Actions */}
          <div
            className="flex-1 min-h-0 flex flex-col rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-bold tracking-widest uppercase"
                style={{ color: 'var(--ld-accent)' }}
              >
                {stageWinnerDisplayMode === 'all'
                  ? `Semua Pemenang Hadiah Ini (${stageWinnerCards.length})`
                  : `Pemenang di Layar Viewer (${stageWinnerCards.length})`}
              </span>
              {activePrizeWinners.length > 0 && (
                <span className="text-[11px] text-white/60">
                  Total Sah: <strong className="text-emerald-300">{activePrizeWinners.length}</strong>
                </span>
              )}
            </div>

            {/* Batch Action Buttons */}
            {!isBusy && (validLastRecords.length > 0 || kocokLagiCount > 0 || canShowAllToggle) && (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {validLastRecords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onForfeitAndRedraw()}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/55 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 transition cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Hanguskan &amp; Undi Ulang</span>
                    </button>
                  )}

                  {kocokLagiCount > 0 && (
                    <button
                      type="button"
                      onClick={onKocokLagi}
                      className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition hover:brightness-110 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--ld-card-bg-elevated)',
                        borderColor: 'var(--ld-accent-bright)',
                        color: 'var(--ld-accent-bright)',
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Kocok Lagi ({kocokLagiCount}) [R]</span>
                    </button>
                  )}
                </div>

                {canShowAllToggle && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStageWinnerDisplayMode(
                        stageWinnerDisplayMode === 'all' ? 'latest' : 'all'
                      )
                    }
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition hover:brightness-110 cursor-pointer"
                    style={{
                      backgroundColor:
                        stageWinnerDisplayMode === 'all'
                          ? 'var(--ld-accent-soft)'
                          : 'var(--ld-surface-sub)',
                      borderColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-bright)',
                    }}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>
                      {stageWinnerDisplayMode === 'all'
                        ? 'Fokus Kocokan Terakhir [A]'
                        : `Tampilkan Semua Pemenang (${activePrizeWinners.length}) [A]`}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Quick Individual Winner Verification List */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
              {stageWinnerCards.length === 0 ? (
                <div className="flex h-full min-h-[100px] items-center justify-center rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-white/50">
                  Belum ada pemenang yang tampil untuk hadiah ini.
                </div>
              ) : (
                stageWinnerCards.map((rec, idx) => {
                  const isForfeited = rec.status === 'Hangus';
                  return (
                    <div
                      key={rec.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                        isForfeited
                          ? 'border-rose-500/30 bg-rose-950/20 opacity-60'
                          : 'border-white/15 bg-black/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-[10px] font-mono font-bold"
                            style={{ color: 'var(--ld-accent)' }}
                          >
                            #{idx + 1}
                          </span>
                          <span
                            className={`truncate text-sm font-bold ${
                              isForfeited ? 'line-through text-white/60' : 'text-white'
                            }`}
                          >
                            {rec.participantName}
                          </span>
                        </div>
                        {rec.participantInfo && (
                          <div className="truncate text-[11px] text-white/60">
                            {rec.participantInfo}
                          </div>
                        )}
                      </div>

                      {!isForfeited && !isBusy ? (
                        <button
                          type="button"
                          onClick={() => onForfeitAndRedraw([rec.id])}
                          className="shrink-0 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                          title="Hanguskan pemenang ini"
                        >
                          Hanguskan
                        </button>
                      ) : (
                        isForfeited && (
                          <span className="shrink-0 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                            Hangus
                          </span>
                        )
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
