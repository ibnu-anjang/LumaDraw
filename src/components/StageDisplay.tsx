import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  Crown,
  Disc,
  ExternalLink,
  Eye,
  History,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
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
  LogoFrameStyle,
  Participant,
  Prize,
  StageWinnerDisplayMode,
  WatermarkSize,
} from '../types';
import { soundEngine } from '../utils/audio';
import { getThemePreset } from '../utils/themes';
import { PrizeShowcaseCard } from './PrizeShowcaseCard';
import { SlotDrum, SlotSpinRequest } from './SlotDrum';
import { SpinWheel, WheelSpinRequest } from './SpinWheel';
import { WinnerRecapModal } from './WinnerRecapModal';

interface StageDisplayProps {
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
  isViewerMode?: boolean;
  isPreviewMonitor?: boolean;
  isStandaloneViewer?: boolean;
  viewerConnected?: boolean;
  onToggleViewerPreview?: () => void;
  onOpenViewerWindow?: () => void;
}

export function fireVictoryConfetti(colors: string[]) {
  confetti({
    particleCount: 115,
    spread: 85,
    startVelocity: 46,
    origin: { y: 0.56 },
    colors,
  });
  window.setTimeout(() => {
    confetti({
      particleCount: 65,
      angle: 60,
      spread: 60,
      origin: { x: 0.1, y: 0.65 },
      colors,
    });
    confetti({
      particleCount: 65,
      angle: 120,
      spread: 60,
      origin: { x: 0.9, y: 0.65 },
      colors,
    });
  }, 160);
  window.setTimeout(() => {
    confetti({
      particleCount: 50,
      spread: 110,
      startVelocity: 32,
      origin: { y: 0.35 },
      colors,
    });
  }, 380);
}

function getFrameClasses(style: LogoFrameStyle): {
  className: string;
  inlineStyle?: CSSProperties;
} {
  switch (style) {
    case 'none':
      return { className: 'bg-transparent border-0 shadow-none p-0' };
    case 'thin-gold':
      return {
        className: 'border bg-black/20 px-2.5 py-1.5 rounded-2xl shadow-md',
        inlineStyle: { borderColor: 'var(--ld-accent)' },
      };
    case 'light-bg':
      return {
        className:
          'border border-white/80 bg-white/95 px-3 py-1.5 rounded-2xl shadow-lg',
      };
    case 'glass':
    default:
      return {
        className:
          'border bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-lg glow-gold',
        inlineStyle: { borderColor: 'var(--ld-card-border)' },
      };
  }
}

function getAutoFitGridClass(count: number, hasSideWheel = false): string {
  if (count <= 1) return hasSideWheel ? 'grid-cols-1' : 'grid-cols-1 max-w-2xl mx-auto';
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2';
  if (count === 3) return hasSideWheel ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-3';
  if (count === 4) return 'grid-cols-2';
  if (count <= 6) return 'grid-cols-2 lg:grid-cols-3';
  if (count <= 9) return 'grid-cols-2 sm:grid-cols-3';
  return 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4';
}

function getDynamicWinnerTypography(
  count: number,
  nameLength: number,
  zoomScale: number
): {
  nameFontSize: string;
  infoFontSize: string;
  cardPadding: string;
} {
  const safeZoom = Math.min(
    zoomScale,
    count >= 7 ? 1.22 : count >= 4 ? 1.38 : 1.75
  );
  const lengthFactor =
    nameLength > 28 ? 0.72 : nameLength > 20 ? 0.84 : nameLength > 14 ? 0.93 : 1;
  const multiplier = +(safeZoom * lengthFactor).toFixed(3);

  if (count === 1) {
    return {
      nameFontSize: `calc(clamp(2rem, 4.4vw, 4.2rem) * ${multiplier})`,
      infoFontSize: `calc(clamp(0.95rem, 1.4vw, 1.35rem) * ${Math.max(0.85, safeZoom * 0.92)})`,
      cardPadding: 'py-8 px-7 sm:py-11 sm:px-8',
    };
  }
  if (count <= 3) {
    return {
      nameFontSize: `calc(clamp(1.3rem, 2.4vw, 2.4rem) * ${multiplier})`,
      infoFontSize: `calc(clamp(0.75rem, 1vw, 0.95rem) * ${Math.max(0.82, safeZoom * 0.9)})`,
      cardPadding: 'py-5 px-4 sm:py-7 sm:px-5',
    };
  }
  if (count <= 6) {
    return {
      nameFontSize: `calc(clamp(1.05rem, 1.75vw, 1.7rem) * ${multiplier})`,
      infoFontSize: `calc(clamp(0.7rem, 0.85vw, 0.85rem) * ${Math.max(0.8, safeZoom * 0.88)})`,
      cardPadding: 'py-3.5 px-3.5 sm:py-4 sm:px-4',
    };
  }
  return {
    nameFontSize: `calc(clamp(0.9rem, 1.35vw, 1.35rem) * ${multiplier})`,
    infoFontSize: `calc(clamp(0.65rem, 0.75vw, 0.78rem) * ${Math.max(0.78, safeZoom * 0.85)})`,
    cardPadding: 'py-2.5 px-3',
  };
}

function LumaWatermarkBadge({ size }: { size: WatermarkSize }) {
  const isMd = size === 'md';
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border bg-black/45 backdrop-blur-md shadow-lg ${
        isMd ? 'px-3.5 py-1.5 text-xs' : 'px-2.5 py-1 text-[10px]'
      }`}
      style={{
        borderColor: 'var(--ld-card-border)',
        color: 'var(--ld-text-muted)',
      }}
    >
      <img
        src="/lumadrawlogo.jpeg"
        alt="LumaDraw"
        className={`rounded-full object-cover ${isMd ? 'h-5 w-5' : 'h-4 w-4'}`}
      />
      <span className="font-medium tracking-wide">
        Powered by <strong style={{ color: 'var(--ld-accent-bright)' }}>LumaDraw</strong>
      </span>
    </div>
  );
}

export function StageDisplay({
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
  isViewerMode = false,
  isPreviewMonitor = false,
  isStandaloneViewer = false,
  viewerConnected = false,
  onToggleViewerPreview,
  onOpenViewerWindow,
}: StageDisplayProps) {
  const [editingHeader, setEditingHeader] = useState(false);
  const [titleDraft, setTitleDraft] = useState(settings.title);
  const [subtitleDraft, setSubtitleDraft] = useState(settings.subtitle);
  const [wheelLockedWinners, setWheelLockedWinners] = useState<Participant[]>([]);

  const theme = getThemePreset(settings.themePreset, settings.customColors);

  useEffect(() => {
    setTitleDraft(settings.title);
    setSubtitleDraft(settings.subtitle);
  }, [settings.title, settings.subtitle]);

  useEffect(() => {
    if (wheelSpinRequest) {
      setWheelLockedWinners([]);
    }
  }, [wheelSpinRequest]);

  const activePrize = prizes.find((p) => p.id === activePrizeId) || prizes[0];
  const allPrizesExhausted = prizes.every((p) => p.remainingQuota <= 0);
  const isBusy = isDrawing || countdownValue !== null;
  const canDraw =
    !isBusy &&
    Boolean(activePrize) &&
    activePrize.remainingQuota > 0 &&
    eligibleParticipants.length > 0;

  const saveHeader = () => {
    onUpdateSettings({
      title: titleDraft.trim() || 'GOLF & GALA LUCKY DRAW',
      subtitle: subtitleDraft.trim() || 'Grand Ballroom Event',
    });
    setEditingHeader(false);
  };

  const handleSlotComplete = (winners: Participant[]) => {
    fireVictoryConfetti(theme.confettiColors);
    onDrawAnimationComplete(winners);
  };

  const handleWheelWinnerLocked = (winner: Participant) => {
    soundEngine.playFanfare();
    setWheelLockedWinners((prev) => [...prev, winner]);
  };

  const handleWheelComplete = (winners: Participant[]) => {
    fireVictoryConfetti(theme.confettiColors);
    onDrawAnimationComplete(winners);
  };

  const validHistory = history.filter((h) => h.status === 'Sah');
  const tickerItems = settings.showForfeitedInViewer ? history : validHistory;

  const activePrizeWinners = activePrize
    ? validHistory.filter((h) => h.prizeId === activePrize.id)
    : [];

  const validLastRecords = lastDrawnRecords.filter((r) => r.status === 'Sah');
  const hasRecentWinner = validLastRecords.length > 0 && !isBusy;

  // Displayed winners respect Operator toggle:
  // 'latest' = focus on latest draw batch (e.g. 2 replacement winners);
  // 'all' = all Sah winners on the active prize together (e.g. 3 old + 2 new = 5).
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
    !isViewerMode &&
    activePrizeWinners.length > 1 &&
    (stageWinnerDisplayMode === 'latest'
      ? activePrizeWinners.length > validLastRecords.length
      : validLastRecords.length > 0 && validLastRecords.length < activePrizeWinners.length);

  const showNextPrizeBtn =
    !isBusy &&
    !isViewerMode &&
    hasNextAvailablePrize &&
    (stageWinnerCards.length > 0 || (activePrize && activePrize.remainingQuota === 0));

  const hasEventLogo = Boolean(settings.eventLogoUrl);
  const hasImageTitle = settings.titleMode === 'image' && Boolean(settings.titleImageUrl);
  const frameStyle = getFrameClasses(settings.logoFrameStyle);

  const wheelSettledWithWinners =
    drawMode === 'wheel' && !isDrawing && stageWinnerCards.length > 0;

  // Shared Auto-Fit Winner Cards Grid renderer (used in both Slot & settled Wheel modes)
  const renderWinnerGrid = (records: DrawRecord[], hasSideWheel = false) => {
    const count = records.length;
    const isSingle = count === 1;
    const gridClass = getAutoFitGridClass(count, hasSideWheel);

    return (
      <div className={`grid w-full gap-3 sm:gap-4 ${gridClass}`}>
        {records.map((record, idx) => {
          const isForfeited = record.status === 'Hangus';
          const typo = getDynamicWinnerTypography(
            count,
            record.participantName.length,
            winnerZoom
          );

          return (
            <div
              key={record.id}
              className={`animate-winner-pop relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 text-center transition-all ${
                isForfeited
                  ? 'border-rose-500/50 bg-rose-950/40 opacity-60'
                  : 'glow-gold-intense'
              } ${typo.cardPadding}`}
              style={
                !isForfeited
                  ? {
                      background:
                        'linear-gradient(to bottom, var(--ld-card-bg-elevated), var(--ld-card-bg), var(--ld-bg-bot))',
                      borderColor: 'var(--ld-accent-bright)',
                    }
                  : undefined
              }
            >
              {!isForfeited && (
                <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer-sweep" />
              )}

              <div className="relative mb-2 flex items-center justify-center">
                {isForfeited ? (
                  <span className="rounded-full bg-rose-500/25 px-3 py-0.5 text-[11px] font-extrabold tracking-widest text-rose-300 uppercase">
                    Hangus
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-extrabold tracking-widest uppercase"
                    style={{
                      borderColor: 'var(--ld-card-border)',
                      backgroundColor: 'var(--ld-accent-soft)',
                      color: 'var(--ld-accent-bright)',
                    }}
                  >
                    <Crown className="h-3 w-3" />
                    <span>
                      {isSingle ? 'Pemenang Sah • Terkunci' : `Pemenang #${idx + 1}`}
                    </span>
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>

              <div
                className={`relative w-full font-display font-bold leading-tight tracking-wide break-words ${
                  isForfeited ? 'line-through opacity-60' : 'text-champagne'
                }`}
                style={{ fontSize: typo.nameFontSize }}
              >
                {record.participantName}
              </div>

              <div
                className="relative mt-1.5 w-full truncate font-semibold"
                style={{
                  color: 'var(--ld-text-muted)',
                  fontSize: typo.infoFontSize,
                }}
              >
                {record.participantInfo || 'Peserta Turnamen'}
              </div>

              {!isViewerMode && count <= 5 && (
                <div
                  className="relative mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-xl bg-black/30 px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ color: 'var(--ld-accent-bright)' }}
                >
                  <Trophy className="h-3 w-3 shrink-0" style={{ color: 'var(--ld-accent)' }} />
                  <span className="truncate">{record.prizeName}</span>
                </div>
              )}

              {!isForfeited && !isViewerMode && (
                <div className="relative mt-2.5">
                  <button
                    type="button"
                    onClick={() => onForfeitAndRedraw([record.id])}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/35 transition cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Hanguskan
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={`relative flex flex-1 flex-col justify-between overflow-hidden px-4 py-3 sm:px-7 sm:py-4 ${
        isPreviewMonitor
          ? 'bg-ballroom h-[720px] w-[1280px] shrink-0'
          : isViewerMode
          ? 'h-screen w-screen'
          : 'min-h-screen'
      }`}
    >
      {/* Custom Backdrop Image + Adjustable Dim Overlay */}
      {settings.backdropUrl && (
        <div
          className={`pointer-events-none inset-0 z-0 ${
            isPreviewMonitor ? 'absolute' : 'fixed'
          }`}
        >
          <img
            src={settings.backdropUrl}
            alt="Stage Backdrop"
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 transition-colors duration-300"
            style={{
              backgroundColor: `rgba(var(--ld-backdrop-tint), ${settings.backdropDim / 100})`,
            }}
          />
        </div>
      )}

      {/* Festive Stage Spotlight Aura */}
      <div
        className={`pointer-events-none left-1/2 top-1/2 z-0 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-700 absolute ${
          isBusy
            ? 'animate-spotlight scale-110 opacity-90'
            : hasRecentWinner
            ? 'scale-105 opacity-75'
            : 'opacity-45'
        }`}
        style={{ backgroundColor: 'var(--ld-spotlight)' }}
      />

      {/* Dramatic 3-2-1 Countdown Overlay */}
      {countdownValue !== null && (
        <div
          className={`inset-0 z-40 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm ${
            isPreviewMonitor ? 'absolute' : 'fixed'
          }`}
        >
          <div
            className="mb-3 rounded-full border px-5 py-1.5 text-xs font-extrabold tracking-[0.25em] uppercase"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
              color: 'var(--ld-accent-bright)',
            }}
          >
            Bersiap Mengundi{activePrize?.category ? ` • ${activePrize.category}` : ''}
          </div>
          <div
            key={countdownValue}
            className="animate-countdown-pop font-display text-[130px] font-bold leading-none text-champagne sm:text-[180px]"
            style={{ filter: 'drop-shadow(0 12px 40px var(--ld-glow-intense))' }}
          >
            {countdownValue}
          </div>
        </div>
      )}

      {/* Winner Recap Overlay (Shortcut W) — rendered on standalone/preview viewer */}
      {!isPreviewMonitor && (
        <WinnerRecapModal
          isOpen={isRecapOpen}
          filterPrizeId={recapFilterPrizeId}
          onChangeFilterPrizeId={onChangeRecapFilter}
          onClose={onToggleRecap}
          history={history}
          prizes={prizes}
          showForfeited={settings.showForfeitedInViewer}
          isViewerMode={isViewerMode}
        />
      )}

      {/* TOP HEADER (Fixed/Compact height) */}
      <header
        className={`relative z-10 shrink-0 flex gap-3 ${
          isPreviewMonitor
            ? 'flex-row items-center justify-between'
            : 'flex-col lg:flex-row lg:items-center lg:justify-between'
        }`}
      >
        <div
          className="flex flex-wrap items-center"
          style={{ gap: `${settings.headerGap}px` }}
        >
          {hasEventLogo ? (
            <div
              className={`relative flex shrink-0 items-center justify-center overflow-hidden ${frameStyle.className}`}
              style={{
                height: `${isViewerMode ? Math.min(settings.headerLogoSize, 88) : settings.headerLogoSize}px`,
                ...(frameStyle.inlineStyle || {}),
              }}
            >
              <img
                src={settings.eventLogoUrl}
                alt="Logo Acara"
                className="h-full w-auto max-w-[220px] object-contain"
              />
            </div>
          ) : (
            <div
              className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border-2 bg-black/30 shadow-lg glow-gold"
              style={{ borderColor: 'var(--ld-card-border)' }}
            >
              <img
                src="/lumadrawlogo.jpeg"
                alt="LumaDraw Logo"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {hasImageTitle ? (
            <div className="flex flex-wrap items-center gap-3">
              <div
                className={`relative flex items-center justify-center overflow-hidden ${frameStyle.className}`}
                style={{
                  height: `${isViewerMode ? Math.min(settings.headerTitleImageSize, 92) : settings.headerTitleImageSize}px`,
                  ...(frameStyle.inlineStyle || {}),
                }}
              >
                <img
                  src={settings.titleImageUrl}
                  alt={settings.title}
                  className="h-full w-auto max-w-[420px] object-contain"
                />
              </div>
              {hasEventLogo && settings.lumaWatermarkPosition === 'header-side' && (
                <LumaWatermarkBadge size={settings.lumaWatermarkSize} />
              )}
            </div>
          ) : editingHeader ? (
            <div className="flex flex-col gap-1.5 sm:min-w-[340px]">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveHeader()}
                className="rounded-lg border px-3 py-1 text-lg font-bold outline-none"
                style={{
                  backgroundColor: 'var(--ld-input-bg)',
                  borderColor: 'var(--ld-accent)',
                  color: 'var(--ld-accent-bright)',
                }}
                placeholder="Judul Acara"
                autoFocus
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={subtitleDraft}
                  onChange={(e) => setSubtitleDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveHeader()}
                  className="flex-1 rounded-lg border border-white/25 px-3 py-1 text-xs text-white outline-none"
                  style={{ backgroundColor: 'var(--ld-input-bg)' }}
                  placeholder="Sub-judul Acara"
                />
                <button
                  type="button"
                  onClick={saveHeader}
                  className="rounded-lg px-3 py-1 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ld-accent)',
                    color: 'var(--ld-accent-contrast)',
                  }}
                >
                  Simpan
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div
                onClick={() => !isFullscreen && !isViewerMode && setEditingHeader(true)}
                className={`group ${!isFullscreen && !isViewerMode ? 'cursor-pointer' : ''}`}
                title={!isFullscreen && !isViewerMode ? 'Klik untuk ubah judul acara' : undefined}
              >
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-bold tracking-wide text-champagne sm:text-3xl lg:text-4xl">
                    {settings.title}
                  </h1>
                  {!isFullscreen && !isViewerMode && (
                    <Pencil
                      className="h-4 w-4 opacity-0 transition group-hover:opacity-100"
                      style={{ color: 'var(--ld-accent)' }}
                    />
                  )}
                </div>
                <p
                  className="text-xs font-semibold tracking-widest uppercase sm:text-sm"
                  style={{ color: 'var(--ld-text-muted)' }}
                >
                  {settings.subtitle}
                </p>
              </div>

              {hasEventLogo && settings.lumaWatermarkPosition === 'header-side' && (
                <LumaWatermarkBadge size={settings.lumaWatermarkSize} />
              )}
            </div>
          )}
        </div>

        {/* Grouped Top-Right Controls (hidden in clean Viewer Mode) */}
        {!isViewerMode && (
          <div className="flex flex-wrap items-center gap-2">
            {!isFullscreen && (
              <div
                className="flex items-center gap-1.5 rounded-2xl border bg-black/20 p-1"
                style={{ borderColor: 'var(--ld-card-border)' }}
              >
                <button
                  type="button"
                  onClick={onOpenViewerWindow}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    viewerConnected
                      ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-400/50'
                      : 'bg-emerald-950/75 text-emerald-200 border border-emerald-500/35 hover:bg-emerald-900/80'
                  }`}
                  title="Buka jendela Layar Viewer bersih untuk Proyektor / Extended Display"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      viewerConnected ? 'bg-emerald-400 animate-pulse' : 'bg-white/40'
                    }`}
                  />
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{viewerConnected ? 'Viewer Aktif' : 'Layar Viewer'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleViewerPreview}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10 transition cursor-pointer"
                  title="Mode Penonton di layar ini untuk Duplicate Display (V)"
                >
                  <Eye className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                  <span className="hidden sm:inline">Penonton</span>
                  <kbd
                    className="hidden rounded bg-black/40 px-1 text-[10px] sm:inline"
                    style={{ color: 'var(--ld-accent)' }}
                  >
                    V
                  </kbd>
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {!isFullscreen && (
                <>
                  <button
                    type="button"
                    onClick={onToggleRecap}
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition shadow cursor-pointer"
                    style={{
                      backgroundColor: isRecapOpen
                        ? 'var(--ld-accent)'
                        : 'var(--ld-card-bg)',
                      borderColor: isRecapOpen
                        ? 'var(--ld-accent)'
                        : 'var(--ld-card-border)',
                      color: isRecapOpen
                        ? 'var(--ld-accent-contrast)'
                        : 'var(--ld-accent-bright)',
                    }}
                    title="Tampilkan Recap Pemenang di Panggung & Viewer (W)"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Pemenang</span>
                    <kbd className="hidden rounded bg-black/30 px-1 text-[10px] sm:inline">
                      W
                    </kbd>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSettings}
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition shadow cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-card-bg)',
                      borderColor: 'var(--ld-card-border)',
                      color: 'var(--ld-accent-bright)',
                    }}
                    title="Pengaturan Acara, Peserta, Hadiah & Tema (O)"
                  >
                    <Settings className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                    <span>Pengaturan</span>
                    <kbd
                      className="hidden rounded bg-black/40 px-1 text-[10px] sm:inline"
                      style={{ color: 'var(--ld-accent)' }}
                    >
                      O
                    </kbd>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleHistory}
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition shadow cursor-pointer"
                    style={{
                      backgroundColor: isHistoryOpen
                        ? 'var(--ld-card-bg-elevated)'
                        : 'var(--ld-card-bg)',
                      borderColor: isHistoryOpen
                        ? 'var(--ld-accent)'
                        : 'rgba(255,255,255,0.18)',
                      color: isHistoryOpen ? 'var(--ld-accent-bright)' : 'rgba(255,255,255,0.9)',
                    }}
                    title="Riwayat Pemenang (H)"
                  >
                    <History className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                    <span className="hidden sm:inline">Riwayat</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => onUpdateSettings({ soundMuted: !settings.soundMuted })}
                className="flex items-center gap-1.5 rounded-xl border border-white/20 px-2.5 py-2 text-xs font-semibold text-white/90 hover:bg-white/10 transition shadow cursor-pointer"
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
                onClick={onToggleFullscreen}
                className="flex items-center gap-1.5 rounded-xl border border-white/20 px-2.5 py-2 text-xs font-semibold text-white/90 hover:bg-white/10 transition shadow cursor-pointer"
                style={{ backgroundColor: 'var(--ld-card-bg)' }}
                title="Mode Fullscreen (F)"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                ) : (
                  <Maximize2 className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Subtle 1-click Fullscreen button on Standalone Viewer ONLY when not yet fullscreen (disappears automatically in fullscreen) */}
        {isStandaloneViewer && !isFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="self-start lg:self-auto flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 text-[11px] font-semibold text-white/75 opacity-65 hover:opacity-100 hover:text-white transition cursor-pointer"
            title="Masuk ke mode Fullscreen penuh tanpa tab/address bar (F atau F11)"
          >
            <Maximize2 className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
            <span>Fullscreen (F / F11)</span>
          </button>
        )}
      </header>

      {/* MAIN BROADCAST SPLIT HERO STAGE (flex-1 min-h-0 fits screen without clipping card glows) */}
      <main
        className={`relative z-10 flex-1 min-h-0 w-full max-w-[1440px] mx-auto grid items-center gap-4 px-2 py-2 ${
          isPreviewMonitor ? 'grid-cols-12' : 'grid-cols-1 xl:grid-cols-12'
        }`}
      >
        <section
          className={`flex flex-col justify-center min-h-0 p-2 sm:p-3 ${
            isPreviewMonitor ? 'col-span-4' : 'xl:col-span-4'
          }`}
        >
          <PrizeShowcaseCard
            prize={activePrize}
            prizes={prizes}
            activePrizeId={activePrizeId}
            activePoolName={activePoolName}
            onSelectPrize={onSelectPrize}
            eligibleParticipants={eligibleParticipants}
            totalPoolParticipants={totalPoolParticipants}
            activePrizeWinners={activePrizeWinners}
            hasRecentWinner={hasRecentWinner}
            isBusy={isBusy}
            isViewerMode={isViewerMode}
          />
        </section>

        <section
          className={`flex h-full min-h-0 flex-col items-center justify-center p-2 sm:p-4 ${
            isPreviewMonitor ? 'col-span-8' : 'xl:col-span-8'
          }`}
        >
          {drawMode === 'wheel' ? (
            <div className="relative flex h-full min-h-0 w-full flex-col items-center justify-center">
              {/* Wheel wrapper: big when idle/spinning; smoothly fades & scales out when winner card reveals */}
              <div
                aria-hidden={wheelSettledWithWinners}
                className={`flex items-center justify-center gap-6 lg:flex-row flex-col transition-all duration-500 ease-out ${
                  wheelSettledWithWinners
                    ? 'pointer-events-none absolute inset-0 scale-75 opacity-0'
                    : 'scale-100 opacity-100'
                }`}
              >
                <div className="shrink-0 flex items-center justify-center">
                  <SpinWheel
                    participants={eligibleParticipants}
                    spinRequest={wheelSpinRequest}
                    theme={theme}
                    isDrawing={isDrawing}
                    sizePreset={settings.wheelSizePreset}
                    isViewerMode={isViewerMode}
                    isPreviewMonitor={isPreviewMonitor}
                    onWinnerLocked={handleWheelWinnerLocked}
                    onSpinComplete={handleWheelComplete}
                  />
                </div>

                {/* Live locked list while spinning multiple winners */}
                {isDrawing && wheelLockedWinners.length > 0 && (
                  <div className="flex w-full max-w-sm flex-col gap-2.5">
                    <div
                      className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase"
                      style={{ color: 'var(--ld-accent-bright)' }}
                    >
                      <Sparkles className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                      <span>Mengunci Pemenang...</span>
                    </div>
                    {wheelLockedWinners.map((winner, idx) => (
                      <div
                        key={`${winner.id}-${idx}`}
                        className="animate-winner-pop rounded-2xl border-2 p-3.5 backdrop-blur-md glow-gold"
                        style={{
                          background:
                            'linear-gradient(135deg, var(--ld-card-bg-elevated) 0%, var(--ld-card-bg) 100%)',
                          borderColor: 'var(--ld-accent-bright)',
                        }}
                      >
                        <div
                          className="truncate text-lg font-extrabold sm:text-xl"
                          style={{ color: 'var(--ld-accent-bright)' }}
                        >
                          {winner.name}
                        </div>
                        <div
                          className="truncate text-xs font-medium"
                          style={{ color: 'var(--ld-text-muted)' }}
                        >
                          {winner.info || 'Peserta Turnamen'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Full-area centered Winner Reveal once wheel settles */}
              {wheelSettledWithWinners && (
                <div className="flex w-full flex-col justify-center gap-3 min-h-0 animate-winner-pop">
                  {!isViewerMode && (
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span
                        className="text-xs font-bold tracking-wider uppercase"
                        style={{ color: 'var(--ld-text-muted)' }}
                      >
                        {stageWinnerDisplayMode === 'all'
                          ? `Semua Pemenang Aktif (${stageWinnerCards.length} Sah)`
                          : `Hasil Undian (${stageWinnerCards.length})`}
                      </span>
                      <div
                        className="inline-flex items-center gap-1 rounded-xl border bg-black/35 px-2 py-1 text-xs backdrop-blur-md"
                        style={{ borderColor: 'var(--ld-card-border)' }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onChangeWinnerZoom(Math.max(0.6, +(winnerZoom - 0.1).toFixed(2)))
                          }
                          className="rounded-lg p-1 text-white/80 hover:bg-white/10 cursor-pointer"
                          title="Perkecil Ukuran Nama (-)"
                        >
                          <ZoomOut className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeWinnerZoom(1)}
                          className="rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold hover:bg-white/10 cursor-pointer"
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
                          className="rounded-lg p-1 text-white/80 hover:bg-white/10 cursor-pointer"
                          title="Perbesar Ukuran Nama (+)"
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {renderWinnerGrid(stageWinnerCards, false)}
                </div>
              )}
            </div>
          ) : isDrawing && slotSpinRequest ? (
            <SlotDrum
              participants={eligibleParticipants}
              spinRequest={slotSpinRequest}
              isViewerMode={isViewerMode}
              onComplete={handleSlotComplete}
            />
          ) : stageWinnerCards.length > 0 ? (
            <div className="flex w-full flex-col justify-center gap-3 min-h-0">
              {/* Minimalist Zoom In / Out Control Bar (Operator only) */}
              {!isViewerMode && (
                <div className="flex items-center justify-between gap-2 px-1">
                  <span
                    className="text-xs font-bold tracking-wider uppercase"
                    style={{ color: 'var(--ld-text-muted)' }}
                  >
                    {stageWinnerDisplayMode === 'all'
                      ? `Semua Pemenang Aktif (${stageWinnerCards.length} Sah)`
                      : `Hasil Undian (${stageWinnerCards.length})`}
                  </span>
                  <div
                    className="inline-flex items-center gap-1 rounded-xl border bg-black/35 px-2 py-1 text-xs backdrop-blur-md"
                    style={{ borderColor: 'var(--ld-card-border)' }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChangeWinnerZoom(Math.max(0.6, +(winnerZoom - 0.1).toFixed(2)))
                      }
                      className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white transition cursor-pointer"
                      title="Perkecil Ukuran Nama (-)"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeWinnerZoom(1)}
                      className="rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold hover:bg-white/10 transition cursor-pointer"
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
                      className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white transition cursor-pointer"
                      title="Perbesar Ukuran Nama (+)"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {renderWinnerGrid(stageWinnerCards, false)}
            </div>
          ) : (
            <div
              className="w-full max-w-2xl rounded-3xl border-2 px-8 py-12 text-center backdrop-blur-md glow-gold"
              style={{
                backgroundColor: 'var(--ld-card-bg)',
                borderColor: 'var(--ld-card-border)',
              }}
            >
              <div
                className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border-2"
                style={{
                  borderColor: 'var(--ld-card-border)',
                  backgroundColor: 'var(--ld-accent-soft)',
                  color: 'var(--ld-accent-bright)',
                }}
              >
                <Award className="h-8 w-8" />
              </div>

              <h2 className="font-display text-3xl font-bold text-champagne sm:text-5xl">
                {allPrizesExhausted ? 'Semua Hadiah Telah Diundi' : 'Siap Mengundi Pemenang'}
              </h2>
              <p className="mt-3 text-sm sm:text-base" style={{ color: 'var(--ld-text-muted)' }}>
                {isViewerMode ? (
                  allPrizesExhausted
                    ? 'Terima kasih atas partisipasi Anda di acara malam ini.'
                    : 'Menunggu undian dimulai oleh panitia...'
                ) : allPrizesExhausted ? (
                  'Isi ulang kuota atau tambah hadiah baru melalui menu Pengaturan (O).'
                ) : (
                  <>
                    Tekan <strong>Mulai Undian</strong> atau tombol{' '}
                    <kbd
                      className="rounded border bg-black/30 px-2 py-0.5 text-xs font-bold"
                      style={{ borderColor: 'var(--ld-card-border)' }}
                    >
                      SPACE
                    </kbd>{' '}
                    untuk memulai pengundian.
                  </>
                )}
              </p>
            </div>
          )}

          {/* Explicit Operator Post-Draw Actions */}
          {!isBusy &&
            !isViewerMode &&
            (validLastRecords.length > 0 ||
              kocokLagiCount > 0 ||
              canShowAllToggle ||
              showNextPrizeBtn) &&
            stageWinnerCards.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 shrink-0">
                {validLastRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onForfeitAndRedraw()}
                    className="flex items-center gap-2 rounded-2xl border border-rose-400/50 bg-rose-950/75 px-4 py-2 text-xs sm:text-sm font-bold text-rose-100 shadow-lg hover:bg-rose-900 transition cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Hanguskan & Undi Ulang</span>
                  </button>
                )}

                {kocokLagiCount > 0 && (
                  <button
                    type="button"
                    onClick={onKocokLagi}
                    className="flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs sm:text-sm font-extrabold shadow-lg transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-card-bg-elevated)',
                      borderColor: 'var(--ld-accent-bright)',
                      color: 'var(--ld-accent-bright)',
                    }}
                    title="Kocok Lagi untuk slot pengganti / sisa kuota (R)"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Kocok Lagi ({kocokLagiCount} Slot)</span>
                    <kbd className="rounded bg-black/40 px-1.5 py-0.5 text-[10px]">R</kbd>
                  </button>
                )}

                {canShowAllToggle && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStageWinnerDisplayMode(
                        stageWinnerDisplayMode === 'all' ? 'latest' : 'all'
                      )
                    }
                    className="flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs sm:text-sm font-extrabold shadow-lg transition hover:brightness-110 cursor-pointer"
                    style={{
                      backgroundColor:
                        stageWinnerDisplayMode === 'all'
                          ? 'var(--ld-accent-soft)'
                          : 'var(--ld-card-bg)',
                      borderColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-bright)',
                    }}
                    title="Tampilkan semua pemenang sah pada hadiah aktif di panggung & layar viewer (A)"
                  >
                    <Users className="h-4 w-4" />
                    <span>
                      {stageWinnerDisplayMode === 'all'
                        ? 'Hanya Kocokan Terakhir'
                        : `Tampilkan Semua Pemenang (${activePrizeWinners.length})`}
                    </span>
                    <kbd className="rounded bg-black/40 px-1.5 py-0.5 text-[10px]">A</kbd>
                  </button>
                )}

                {showNextPrizeBtn && (
                  <button
                    type="button"
                    onClick={onNextPrize}
                    className="flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold shadow-lg transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }}
                  >
                    <span>Lanjut ke Hadiah Berikutnya</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
        </section>
      </main>

      {/* BOTTOM AREA (shrink-0 fixed & neat) */}
      <footer className="relative z-10 shrink-0 flex flex-col gap-2.5 pt-1">
        {/* Corner Watermark for "Powered by LumaDraw" when Event Logo is active */}
        {hasEventLogo &&
          (settings.lumaWatermarkPosition === 'bottom-left' ||
            settings.lumaWatermarkPosition === 'bottom-right') && (
            <div
              className={`pointer-events-none flex ${
                settings.lumaWatermarkPosition === 'bottom-left'
                  ? 'justify-start'
                  : 'justify-end'
              }`}
            >
              <LumaWatermarkBadge size={settings.lumaWatermarkSize} />
            </div>
          )}

        {settings.showTicker && tickerItems.length > 0 && (
          <div
            className="overflow-hidden rounded-2xl border py-2 px-3 backdrop-blur-md"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
              color: 'var(--ld-accent-bright)',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="shrink-0 rounded-lg px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest uppercase"
                style={{
                  backgroundColor: 'var(--ld-accent)',
                  color: 'var(--ld-accent-contrast)',
                }}
              >
                Pemenang ({validHistory.length})
              </span>
              <div className="relative flex-1 overflow-hidden whitespace-nowrap">
                <div
                  className={`inline-flex items-center gap-6 text-xs font-semibold ${
                    tickerItems.length >= 2 ? 'animate-ticker' : ''
                  }`}
                  style={
                    {
                      '--ld-ticker-duration': `${settings.tickerSpeedSeconds}s`,
                    } as CSSProperties
                  }
                >
                  {(tickerItems.length >= 2
                    ? [...tickerItems, ...tickerItems]
                    : tickerItems
                  ).map((item, idx) => (
                    <span
                      key={`${item.id}-${idx}`}
                      className={`inline-flex items-center gap-1.5 ${
                        item.status === 'Hangus' ? 'opacity-55 line-through' : ''
                      }`}
                    >
                      <span className="font-mono" style={{ color: 'var(--ld-accent)' }}>
                        #{item.sequence}
                      </span>
                      <strong>{item.participantName}</strong>
                      <span className="opacity-70">({item.prizeName})</span>
                      {item.status === 'Hangus' && (
                        <span className="rounded bg-rose-500/30 px-1.5 py-0.2 text-[10px] text-rose-200 no-underline">
                          HANGUS
                        </span>
                      )}
                      <span className="ml-3 opacity-35">•</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Operator Bottom Control Bar (hidden in clean Viewer Mode) */}
        {!isViewerMode ? (
          <div className="flex justify-center">
            <div
              className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border p-2 shadow-2xl backdrop-blur-md text-white"
              style={{
                backgroundColor: 'var(--ld-card-bg)',
                borderColor: 'var(--ld-card-border)',
              }}
            >
              {/* Mode Toggle */}
              <div className="flex items-center rounded-xl bg-black/35 p-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onChangeDrawMode('slot')}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  style={
                    drawMode === 'slot'
                      ? {
                          backgroundColor: 'var(--ld-accent)',
                          color: 'var(--ld-accent-contrast)',
                        }
                      : { color: 'rgba(255,255,255,0.85)' }
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Slot Drum</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onChangeDrawMode('wheel')}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  style={
                    drawMode === 'wheel'
                      ? {
                          backgroundColor: 'var(--ld-accent)',
                          color: 'var(--ld-accent-contrast)',
                        }
                      : { color: 'rgba(255,255,255,0.85)' }
                  }
                >
                  <Disc className="h-3.5 w-3.5" />
                  <span>Spinning Wheel</span>
                </button>
              </div>

              {/* Duration Selector */}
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
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                      drawDuration === opt.value
                        ? 'bg-white/20 ring-1'
                        : 'text-white/75 hover:text-white'
                    }`}
                    style={
                      drawDuration === opt.value
                        ? {
                            color: 'var(--ld-accent-bright)',
                            borderColor: 'var(--ld-accent)',
                          }
                        : undefined
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Draw Count Selector */}
              <div className="flex items-center gap-1 rounded-xl bg-black/35 p-1">
                <span className="px-1.5 text-[11px] font-semibold text-white/70">Tarik:</span>
                {([1, 3, 5, 10] as unknown as DrawCount[]).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => onChangeDrawCount(cnt)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                      drawCount === cnt
                        ? 'bg-white/20 ring-1'
                        : 'text-white/75 hover:text-white'
                    }`}
                    style={
                      drawCount === cnt
                        ? {
                            color: 'var(--ld-accent-bright)',
                            borderColor: 'var(--ld-accent)',
                          }
                        : undefined
                    }
                  >
                    {cnt}
                  </button>
                ))}
              </div>

              {/* Quick 3-2-1 Countdown Toggle */}
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  onUpdateSettings({ enableCountdown: !settings.enableCountdown })
                }
                className="flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                style={
                  settings.enableCountdown
                    ? {
                        borderColor: 'var(--ld-accent)',
                        backgroundColor: 'var(--ld-accent-soft)',
                        color: 'var(--ld-accent-bright)',
                      }
                    : {
                        borderColor: 'rgba(255,255,255,0.15)',
                        backgroundColor: 'rgba(0,0,0,0.3)',
                        color: 'rgba(255,255,255,0.65)',
                      }
                }
                title="Aktifkan Hitung Mundur 3-2-1 sebelum undian dimulai"
              >
                <Timer className="h-3.5 w-3.5" />
                <span>3-2-1</span>
              </button>

              {/* Primary Draw CTA */}
              <button
                type="button"
                disabled={!canDraw}
                onClick={onStartDraw}
                className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-extrabold tracking-wide shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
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
                    : `MULAI UNDIAN (${Math.min(drawCount, activePrize?.remainingQuota || 0, eligibleParticipants.length)})`}
                </span>
              </button>
            </div>
          </div>
        ) : (
          !isStandaloneViewer && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onToggleViewerPreview}
                className="rounded-xl bg-black/25 px-3 py-1.5 text-[11px] font-medium text-white/40 opacity-25 hover:opacity-100 hover:text-white transition cursor-pointer"
              >
                Tekan V untuk kembali ke Pengaturan
              </button>
            </div>
          )
        )}
      </footer>
    </div>
  );
}
