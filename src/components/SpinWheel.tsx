import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Participant, WheelSizePreset } from '../types';
import { soundEngine } from '../utils/audio';
import { ThemePreset } from '../utils/themes';

export interface WheelSpinRequest {
  id: number;
  winners: Participant[];
  durationMs: number;
}

interface SpinWheelProps {
  participants: Participant[];
  spinRequest: WheelSpinRequest | null;
  theme: ThemePreset;
  isDrawing?: boolean;
  sizePreset?: WheelSizePreset;
  isViewerMode?: boolean;
  isPreviewMonitor?: boolean;
  onWinnerLocked?: (winner: Participant, index: number) => void;
  onSpinComplete: (winners: Participant[]) => void;
}

export function SpinWheel({
  participants,
  spinRequest,
  theme,
  isDrawing = false,
  sizePreset = 'lg',
  isViewerMode = false,
  isPreviewMonitor = false,
  onWinnerLocked,
  onSpinComplete,
}: SpinWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const [pointerName, setPointerName] = useState<string>('');

  // Keep wheel segments readable (max 32 segments), always guaranteeing current winners are included
  const wheelSegments = useMemo(() => {
    const maxSegments = 32;
    const base = participants.slice(0, maxSegments);

    if (spinRequest?.winners.length) {
      const result = [...base];
      spinRequest.winners.forEach((winner, idx) => {
        if (!result.some((p) => p.id === winner.id)) {
          const replaceIdx = (idx * 5) % Math.max(1, result.length);
          result[replaceIdx] = winner;
        }
      });
      return result;
    }

    return base;
  }, [participants, spinRequest]);

  // Draw wheel on canvas
  const drawWheel = (rotation: number, segments: Participant[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 620;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 22;

    // Outer themed metallic rim
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 11, 0, Math.PI * 2);
    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, theme.accentBrightHex);
    rimGrad.addColorStop(0.5, theme.accentHex);
    rimGrad.addColorStop(1, theme.swatchPrimary);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    if (segments.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = theme.hubBgHex;
      ctx.fill();
      ctx.fillStyle = theme.accentBrightHex;
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Belum ada peserta eligible', cx, cy);
      ctx.restore();
      return;
    }

    const sliceAngle = (Math.PI * 2) / segments.length;

    segments.forEach((p, i) => {
      const startAngle = rotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const palette = theme.wheelSegments[i % theme.wheelSegments.length];

      // Segment wedge
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = palette.bg;
      ctx.fill();

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `${theme.accentHex}88`;
      ctx.stroke();

      // Segment text
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.text;

      const fontSize = segments.length > 22 ? 14.5 : segments.length > 14 ? 17 : 19.5;
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;

      const label = p.name.length > 18 ? p.name.slice(0, 16) + '…' : p.name;
      ctx.fillText(label, radius - 22, 0);
      ctx.restore();
    });

    // Rim LED marquee bulbs
    const bulbCount = Math.max(16, segments.length);
    const pulsePhase = Math.floor(performance.now() / 140) % 2;
    for (let i = 0; i < bulbCount; i++) {
      const angle = rotation + (i * Math.PI * 2) / bulbCount;
      const sx = cx + Math.cos(angle) * (radius + 5.5);
      const sy = cy + Math.sin(angle) * (radius + 5.5);
      const isLit = isDrawing ? (i + pulsePhase) % 2 === 0 : i % 2 === 0;
      ctx.beginPath();
      ctx.arc(sx, sy, isLit ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isLit ? '#FFFDF0' : '#4A3808';
      ctx.fill();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fillStyle = theme.hubBgHex;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = theme.accentHex;
    ctx.stroke();

    ctx.fillStyle = theme.accentBrightHex;
    ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LUMA', cx, cy - 7);
    ctx.fillStyle = theme.accentHex;
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('DRAW', cx, cy + 9);

    ctx.restore();
  };

  // Draw synchronously before first browser paint so canvas never flashes empty inside glow wrapper
  useLayoutEffect(() => {
    if (!spinRequest) {
      drawWheel(rotationRef.current, wheelSegments);
    }
  }, [wheelSegments, spinRequest, theme]);

  // Execute spin animation (supports 1, 3, or 5 sequential spins)
  useEffect(() => {
    if (!spinRequest || spinRequest.winners.length === 0 || wheelSegments.length === 0) {
      return;
    }

    let cancelled = false;
    const winners = spinRequest.winners;
    const sliceAngle = (Math.PI * 2) / wheelSegments.length;
    const perSpinDuration =
      winners.length > 1
        ? Math.max(1800, Math.round(spinRequest.durationMs / Math.min(winners.length, 2.2)))
        : spinRequest.durationMs;

    const runSingleSpin = (winnerIdxInBatch: number) => {
      if (cancelled) return;
      const winner = winners[winnerIdxInBatch];
      let targetSegmentIdx = wheelSegments.findIndex((p) => p.id === winner.id);
      if (targetSegmentIdx === -1) targetSegmentIdx = 0;

      // Top pointer is at -Math.PI / 2.
      // We want rotation + (targetSegmentIdx + 0.5) * sliceAngle === -Math.PI / 2 (mod 2PI)
      const jitter = (Math.random() - 0.5) * sliceAngle * 0.45;
      const desiredMod =
        ((-Math.PI / 2 - (targetSegmentIdx + 0.5) * sliceAngle + jitter) % (Math.PI * 2) +
          Math.PI * 2) %
        (Math.PI * 2);

      const currentRot = rotationRef.current;
      const currentMod = ((currentRot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let deltaMod = desiredMod - currentMod;
      if (deltaMod <= 0) deltaMod += Math.PI * 2;

      const extraSpins = winners.length > 1 ? 4 : perSpinDuration >= 7000 ? 10 : perSpinDuration >= 4000 ? 7 : 5;
      const startRot = currentRot;
      const targetRot = currentRot + extraSpins * Math.PI * 2 + deltaMod;
      const startTime = performance.now();
      let lastTickIndex = Math.floor((startRot + Math.PI / 2) / sliceAngle);

      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / perSpinDuration);
        // Quartic / exponential ease-out for dramatic slowdown
        const eased = 1 - Math.pow(1 - t, 4.2);
        const rot = startRot + (targetRot - startRot) * eased;

        rotationRef.current = rot;
        drawWheel(rot, wheelSegments);

        const currentTickIndex = Math.floor((rot + Math.PI / 2) / sliceAngle);
        if (currentTickIndex !== lastTickIndex) {
          lastTickIndex = currentTickIndex;
          soundEngine.playTick(t);
          // Determine exact segment currently under -Math.PI / 2 needle
          const normalizedAngle =
            ((-Math.PI / 2 - rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          const segIdx =
            Math.floor(normalizedAngle / sliceAngle) % wheelSegments.length;
          const passing = wheelSegments[segIdx];
          if (passing) setPointerName(passing.name);
        }

        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(tick);
        } else {
          setPointerName(winner.name);
          soundEngine.playLockImpact();
          onWinnerLocked?.(winner, winnerIdxInBatch);
          if (winnerIdxInBatch + 1 < winners.length) {
            timeoutRef.current = window.setTimeout(() => {
              runSingleSpin(winnerIdxInBatch + 1);
            }, 550);
          } else {
            onSpinComplete(winners);
          }
        }
      };

      animFrameRef.current = requestAnimationFrame(tick);
    };

    runSingleSpin(0);

    return () => {
      cancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [spinRequest]);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Live Pointer Ticker above the needle */}
      <div className="mb-2 min-h-[34px] flex items-center justify-center">
        {pointerName ? (
          <div
            className="rounded-full border px-4 py-1 text-xs font-extrabold tracking-wide shadow-lg transition-all"
            style={{
              backgroundColor: isDrawing
                ? theme.isLight
                  ? 'rgba(234, 88, 12, 0.16)'
                  : 'rgba(245, 158, 11, 0.2)'
                : 'var(--ld-card-bg)',
              borderColor: isDrawing
                ? theme.isLight
                  ? '#EA580C'
                  : 'rgba(251, 191, 36, 0.7)'
                : 'var(--ld-accent)',
              color: isDrawing
                ? theme.isLight
                  ? '#9A3412'
                  : '#FEF3C7'
                : 'var(--ld-accent-bright)',
            }}
          >
            {isDrawing ? '🎯 ' : '🏆 '}
            {pointerName}
          </div>
        ) : (
          <div
            className="rounded-full border bg-black/25 px-4 py-1 text-[11px] font-semibold"
            style={{
              borderColor: 'var(--ld-card-border)',
              color: 'var(--ld-text-muted)',
            }}
          >
            Siap Diputar ({participants.length} Peserta)
          </div>
        )}
      </div>

      {/* Top Pointer Needle */}
      <div className="relative z-20 -mb-4 flex flex-col items-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]">
        <div
          className="h-3.5 w-3.5 rounded-full"
          style={{
            backgroundColor: theme.accentBrightHex,
            boxShadow: `0 0 0 2px ${theme.contrastTextHex}`,
          }}
        />
        <div
          className="h-0 w-0 border-l-[15px] border-r-[15px] border-t-[28px] border-l-transparent border-r-transparent"
          style={{
            borderTopColor: theme.accentBrightHex,
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
          }}
        />
      </div>

      {/* Wheel Canvas (dramatic viewport-fitted sizing based on operator preset) */}
      {(() => {
        const wheelDiameter = isPreviewMonitor
          ? sizePreset === 'md'
            ? '350px'
            : sizePreset === 'full'
            ? '500px'
            : '430px'
          : sizePreset === 'md'
          ? 'min(48vh, 40vw, 420px)'
          : sizePreset === 'full'
          ? isViewerMode
            ? 'min(72vh, 58vw, 680px)'
            : 'min(62vh, 50vw, 560px)'
          : isViewerMode
          ? 'min(60vh, 48vw, 520px)'
          : 'min(55vh, 45vw, 480px)';
        return (
          <div
            className="relative rounded-full p-2 transition-[width,height] duration-300 ease-out"
            style={{
              boxShadow: '0 0 65px var(--ld-glow)',
              width: wheelDiameter,
              height: wheelDiameter,
            }}
          >
            <canvas
              ref={canvasRef}
              width={620}
              height={620}
              className="block h-full w-full rounded-full"
            />
          </div>
        );
      })()}
    </div>
  );
}
