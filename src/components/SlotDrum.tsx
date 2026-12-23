import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { Participant } from '../types';
import { soundEngine } from '../utils/audio';
import {
  getAutoFitGridClass,
  getDynamicWinnerTypography,
  getSlotRowHeightPx,
} from '../utils/winnerSizing';

export interface SlotSpinRequest {
  id: number;
  winners: Participant[];
  durationMs: number;
}

interface SlotDrumProps {
  participants: Participant[];
  spinRequest: SlotSpinRequest;
  zoomScale?: number;
  isViewerMode?: boolean;
  onComplete: (winners: Participant[]) => void;
}

function buildReelStrip(
  pool: Participant[],
  winner: Participant,
  totalMainItems: number,
  seedOffset: number
): Participant[] {
  const safePool = pool.length > 0 ? pool : [winner];
  const strip: Participant[] = [];

  for (let i = 0; i < totalMainItems; i++) {
    let candidate =
      safePool[(i * 7 + seedOffset * 13 + Math.floor(Math.random() * safePool.length)) % safePool.length];
    if (strip.length > 0 && candidate.id === strip[strip.length - 1].id && safePool.length > 1) {
      const altIdx = (safePool.findIndex((p) => p.id === candidate.id) + 1) % safePool.length;
      candidate = safePool[altIdx];
    }
    strip.push(candidate);
  }

  if (strip.length > 0 && strip[strip.length - 1].id === winner.id && safePool.length > 1) {
    const other = safePool.find((p) => p.id !== winner.id);
    if (other) strip[strip.length - 1] = other;
  }

  strip.push(winner);

  const trailing = safePool.find((p) => p.id !== winner.id) || winner;
  strip.push(trailing);

  return strip;
}

export function SlotDrum({
  participants,
  spinRequest,
  zoomScale = 1,
  isViewerMode = false,
  onComplete,
}: SlotDrumProps) {
  const totalSlots = spinRequest.winners.length;
  const rowHeight = getSlotRowHeightPx(totalSlots, zoomScale);
  const itemCount =
    spinRequest.durationMs >= 7000 ? 64 : spinRequest.durationMs >= 4000 ? 48 : 34;

  const strips = useMemo(() => {
    return spinRequest.winners.map((winner, idx) =>
      buildReelStrip(participants, winner, itemCount, idx + 1)
    );
  }, [spinRequest.id]);

  const [offsets, setOffsets] = useState<number[]>(() =>
    spinRequest.winners.map(() => 0)
  );
  const [lockedSlots, setLockedSlots] = useState<boolean[]>(() =>
    spinRequest.winners.map(() => false)
  );
  const [overallProgress, setOverallProgress] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const count = spinRequest.winners.length;
    const totalDur = spinRequest.durationMs;
    const startTime = performance.now();
    const staggerMs = count > 1 ? Math.min(350, Math.round(totalDur * 0.12)) : 0;
    const targetOffset = (itemCount - 1) * rowHeight;

    let lastTickRow = -1;
    const lockedFlags = new Array<boolean>(count).fill(false);

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const globalT = Math.min(1, elapsed / totalDur);
      setOverallProgress(globalT);

      const nextOffsets: number[] = [];
      let allDone = true;

      for (let i = 0; i < count; i++) {
        const slotDur = totalDur - (count - 1 - i) * staggerMs;
        const t = Math.min(1, elapsed / Math.max(800, slotDur));
        const eased = 1 - Math.pow(1 - t, 3.15);
        const px = eased * targetOffset;
        nextOffsets.push(px);

        if (t < 1) {
          allDone = false;
        } else if (!lockedFlags[i]) {
          lockedFlags[i] = true;
          soundEngine.playLockImpact();
          setLockedSlots([...lockedFlags]);
        }
      }

      const leadRow = Math.floor(nextOffsets[count - 1] / rowHeight);
      if (leadRow !== lastTickRow && !allDone) {
        lastTickRow = leadRow;
        soundEngine.playTick(globalT);
      }

      setOffsets(nextOffsets);

      if (!allDone) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        setOverallProgress(1);
        soundEngine.playFanfare();
        onComplete(spinRequest.winners);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [spinRequest.id]);

  return (
    <div className="w-full space-y-4">
      {!isViewerMode && (
        <div className="mx-auto max-w-md space-y-1.5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/60 bg-amber-500/20 px-3.5 py-0.5 text-[11px] font-bold tracking-widest text-amber-200 uppercase">
            <Sparkles className="h-3 w-3 animate-spin" />
            <span>
              {overallProgress < 0.85 ? 'Menggulir...' : 'Bersiap Mengunci...'}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/35">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: `${Math.round(overallProgress * 100)}%`,
                background:
                  'linear-gradient(to right, var(--ld-accent), var(--ld-accent-bright), var(--ld-accent))',
              }}
            />
          </div>
        </div>
      )}

      {/* Physical Vertical Drum Reels matched cleanly to final winner scale */}
      <div
        className={`grid w-full gap-3 sm:gap-4 ${getAutoFitGridClass(totalSlots, false)}`}
      >
        {strips.map((strip, slotIdx) => {
          const isLocked = lockedSlots[slotIdx];
          const offset = offsets[slotIdx] || 0;
          const drumHeight = rowHeight * 3;
          const fadeHeight = Math.max(36, Math.round(rowHeight * 0.65));

          return (
            <div
              key={`${spinRequest.id}-${slotIdx}`}
              className={`relative overflow-hidden rounded-3xl border-2 transition-colors duration-300 ${
                isLocked ? 'glow-gold-intense' : 'shadow-2xl'
              }`}
              style={{
                height: `${drumHeight}px`,
                backgroundColor: 'var(--ld-card-bg)',
                borderColor: isLocked ? 'var(--ld-accent-bright)' : 'var(--ld-card-border)',
              }}
            >
              {/* Top & Bottom Fade Masks */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-20"
                style={{
                  height: `${fadeHeight}px`,
                  background:
                    'linear-gradient(to bottom, var(--ld-card-bg) 20%, transparent 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
                style={{
                  height: `${fadeHeight}px`,
                  background:
                    'linear-gradient(to top, var(--ld-card-bg) 20%, transparent 100%)',
                }}
              />

              {/* Center Target Focus Window */}
              <div
                className="pointer-events-none absolute inset-x-2 z-10 rounded-2xl border-2 transition-all duration-300"
                style={{
                  top: `${rowHeight}px`,
                  height: `${rowHeight}px`,
                  borderColor: isLocked ? 'var(--ld-accent)' : 'rgba(251, 191, 36, 0.75)',
                  backgroundColor: isLocked ? 'var(--ld-accent-soft)' : 'rgba(251, 191, 36, 0.08)',
                }}
              >
                <div
                  className="absolute -left-1.5 top-1/2 -translate-y-1/2 h-0 w-0 border-y-[7px] border-l-[10px] border-y-transparent"
                  style={{ borderLeftColor: 'var(--ld-accent)' }}
                />
                <div
                  className="absolute -right-1.5 top-1/2 -translate-y-1/2 h-0 w-0 border-y-[7px] border-r-[10px] border-y-transparent"
                  style={{ borderRightColor: 'var(--ld-accent)' }}
                />
              </div>

              {/* Slot Locked Indicator (Operator multi-slot only; never leaks "Slot #1" on spin/viewer) */}
              {isLocked && !isViewerMode && totalSlots > 1 && (
                <div
                  className="pointer-events-none absolute right-3 top-2 z-30 flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase"
                  style={{
                    backgroundColor: 'var(--ld-card-bg)',
                    borderColor: 'var(--ld-card-border)',
                    color: 'var(--ld-accent-bright)',
                  }}
                >
                  <Lock className="h-3 w-3 text-emerald-400" />
                  <span>Terkunci</span>
                </div>
              )}

              {/* Moving Physical Strip */}
              <div
                className="will-change-transform"
                style={{ transform: `translate3d(0, -${offset}px, 0)` }}
              >
                {strip.map((person, rowIdx) => {
                  const typo = getDynamicWinnerTypography(
                    totalSlots,
                    person.name.length,
                    zoomScale
                  );
                  return (
                    <div
                      key={`${person.id}-${rowIdx}`}
                      className="flex flex-col items-center justify-center px-6 sm:px-8 text-center select-none overflow-hidden"
                      style={{ height: `${rowHeight}px` }}
                    >
                      <div
                        className="w-full truncate font-display font-bold leading-tight tracking-wide text-champagne"
                        style={{ fontSize: typo.nameFontSize }}
                      >
                        {person.name}
                      </div>
                      <div
                        className="mt-0.5 w-full truncate font-semibold"
                        style={{
                          color: 'var(--ld-text-muted)',
                          fontSize: typo.infoFontSize,
                        }}
                      >
                        {person.info || 'Peserta Turnamen'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
