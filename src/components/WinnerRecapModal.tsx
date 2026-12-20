import { useEffect } from 'react';
import { Award, Trophy, X } from 'lucide-react';
import { DrawRecord, Prize } from '../types';

interface WinnerRecapModalProps {
  isOpen: boolean;
  filterPrizeId: string;
  onChangeFilterPrizeId: (prizeId: string) => void;
  onClose: () => void;
  history: DrawRecord[];
  prizes: Prize[];
  showForfeited: boolean;
  isViewerMode?: boolean;
}

export function WinnerRecapModal({
  isOpen,
  filterPrizeId,
  onChangeFilterPrizeId,
  onClose,
  history,
  prizes,
  showForfeited,
  isViewerMode = false,
}: WinnerRecapModalProps) {
  useEffect(() => {
    if (!isOpen || isViewerMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isViewerMode, onClose]);

  if (!isOpen) return null;

  const visibleHistory = history.filter((item) => {
    if (!showForfeited && item.status === 'Hangus') return false;
    if (filterPrizeId !== 'all' && item.prizeId !== filterPrizeId) return false;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 shadow-2xl glow-gold-intense animate-winner-pop"
        style={{
          backgroundColor: 'var(--ld-drawer-bg)',
          borderColor: 'var(--ld-accent)',
          color: 'var(--ld-text-main)',
        }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-6 py-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: 'var(--ld-accent-soft)',
                borderColor: 'var(--ld-card-border)',
                color: 'var(--ld-accent-bright)',
              }}
            >
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-champagne sm:text-3xl">
                Rekap Pemenang Terpilih
              </h2>
              <p className="text-xs" style={{ color: 'var(--ld-text-muted)' }}>
                Total {visibleHistory.length} pemenang ditampilkan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isViewerMode && (
              <select
                value={filterPrizeId}
                onChange={(e) => onChangeFilterPrizeId(e.target.value)}
                className="rounded-xl border px-3 py-2 text-xs font-bold outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--ld-input-bg)',
                  borderColor: 'var(--ld-card-border)',
                  color: 'var(--ld-accent-bright)',
                }}
              >
                <option value="all" className="bg-slate-950 text-white">
                  Semua Hadiah
                </option>
                {prizes.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-950 text-white">
                    {p.category.trim() ? `[${p.category.trim()}] ` : ''}
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            {!isViewerMode && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/15 p-2 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                title="Tutup Rekap (W / Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Grid of Winners */}
        <div className="flex-1 overflow-y-auto p-6">
          {visibleHistory.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 p-8 text-center">
              <Award className="mb-2 h-10 w-10 opacity-45" style={{ color: 'var(--ld-accent)' }} />
              <p className="text-sm font-semibold text-white/75">
                Belum ada pemenang pada kategori ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleHistory.map((item) => {
                const isForfeited = item.status === 'Hangus';
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 transition ${
                      isForfeited ? 'border-rose-500/40 bg-rose-950/25 opacity-60' : ''
                    }`}
                    style={
                      !isForfeited
                        ? {
                            backgroundColor: 'var(--ld-card-bg)',
                            borderColor: 'var(--ld-card-border)',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold" style={{ color: 'var(--ld-accent)' }}>
                        #{item.sequence}
                      </span>
                      {isForfeited && (
                        <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 uppercase">
                          Hangus
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1.5 font-display text-2xl font-bold leading-snug ${
                        isForfeited ? 'line-through opacity-70' : 'text-champagne'
                      }`}
                    >
                      {item.participantName}
                    </div>
                    {item.participantInfo && (
                      <div className="mt-0.5 text-xs" style={{ color: 'var(--ld-text-muted)' }}>
                        {item.participantInfo}
                      </div>
                    )}
                    <div
                      className="mt-2.5 border-t border-white/10 pt-2 text-xs font-semibold"
                      style={{ color: 'var(--ld-accent-bright)' }}
                    >
                      🎁 {item.prizeName}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
