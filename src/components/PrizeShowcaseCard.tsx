import { useEffect, useState } from 'react';
import { CheckCircle2, Crown, Gift, ShoppingBag, Ticket, Trophy, Users } from 'lucide-react';
import { DrawRecord, Participant, Prize } from '../types';

interface PrizeShowcaseCardProps {
  prize?: Prize;
  prizes: Prize[];
  activePrizeId: string;
  activePoolName?: string;
  onSelectPrize: (id: string) => void;
  eligibleParticipants: Participant[];
  totalPoolParticipants: number;
  activePrizeWinners: DrawRecord[];
  hasRecentWinner: boolean;
  isBusy: boolean;
  isViewerMode: boolean;
}

function getContextualPrizeIcon(prize?: Prize) {
  const haystack = `${prize?.category || ''} ${prize?.name || ''}`.toLowerCase();

  if (/grand|utama|mobil|motor|umrah|emas|gold|1st/.test(haystack)) {
    return Crown;
  }
  if (/voucher|tiket|ticket|hotel|menginap|green fee|travel|wisata/.test(haystack)) {
    return Ticket;
  }
  if (/merch|stick|golf|jersey|kaos|bag|tas|tumbler|topi|vip/.test(haystack)) {
    return ShoppingBag;
  }
  if (/doorprize|hadiah/.test(haystack)) {
    return Gift;
  }
  return Trophy;
}

export function PrizeShowcaseCard({
  prize,
  prizes,
  activePrizeId,
  activePoolName,
  onSelectPrize,
  eligibleParticipants,
  totalPoolParticipants,
  activePrizeWinners,
  hasRecentWinner,
  isBusy,
  isViewerMode,
}: PrizeShowcaseCardProps) {
  const IconComponent = getContextualPrizeIcon(prize);
  const categoryLabel = prize?.category?.trim() || '';
  const [imageFit, setImageFit] = useState<'cover' | 'contain'>('cover');

  useEffect(() => {
    setImageFit('cover');
  }, [prize?.imageUrl]);

  return (
    <div
      className="group overflow-hidden rounded-3xl border-2 backdrop-blur-md transition-all duration-500 glow-gold"
      style={{
        backgroundColor: 'var(--ld-card-bg)',
        borderColor: 'var(--ld-card-border)',
        color: 'var(--ld-text-main)',
      }}
    >
      {/* Prize Visual / Photo Area (locked 16:9 matching cropper so what you crop is what viewers see) */}
      <div
        className="relative aspect-video w-full overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 30% 25%, var(--ld-accent-soft) 0%, transparent 55%), linear-gradient(145deg, var(--ld-bg-top) 0%, var(--ld-bg-mid) 60%, var(--ld-bg-bot) 100%)',
        }}
      >
        {prize?.imageUrl ? (
          <>
            <img
              src={prize.imageUrl}
              alt={prize.name}
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth && naturalHeight) {
                  const ratio = naturalWidth / naturalHeight;
                  setImageFit(Math.abs(ratio - 16 / 9) <= 0.12 ? 'cover' : 'contain');
                }
              }}
              className={`h-full w-full transition-transform duration-700 ease-out ${
                imageFit === 'cover' ? 'object-cover' : 'object-contain p-1.5'
              } ${hasRecentWinner ? 'scale-108' : 'group-hover:scale-105'}`}
            />
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                hasRecentWinner ? 'opacity-100' : 'opacity-40'
              }`}
              style={{
                boxShadow: 'inset 0 0 40px var(--ld-glow-intense)',
              }}
            />
          </>
        ) : (
          /* Interactive Glassmorphism Card when no photo is uploaded */
          <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center backdrop-blur-md">
            {/* Subtle diagonal shimmer */}
            <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/12 to-transparent animate-shimmer-sweep" />

            {/* Ambient glass orb */}
            <div
              className="pointer-events-none absolute h-40 w-40 rounded-full blur-2xl opacity-50 transition-transform duration-700 group-hover:scale-125"
              style={{ backgroundColor: 'var(--ld-accent-soft)' }}
            />

            {/* Floating glass icon medallion */}
            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-3xl border border-white/25 bg-white/10 backdrop-blur-xl shadow-2xl transition-transform duration-500 animate-float-gentle ${
                hasRecentWinner ? 'scale-110' : 'group-hover:scale-105'
              }`}
              style={{
                boxShadow:
                  '0 12px 35px var(--ld-glow), inset 0 1px 0 rgba(255,255,255,0.35)',
              }}
            >
              <IconComponent
                className="h-11 w-11 transition-transform duration-500 group-hover:rotate-3"
                style={{ color: 'var(--ld-accent-bright)' }}
              />
            </div>

            {categoryLabel && (
              <span
                className="relative mt-3.5 text-[11px] font-bold tracking-[0.25em] uppercase opacity-80"
                style={{ color: 'var(--ld-accent-bright)' }}
              >
                {categoryLabel}
              </span>
            )}
          </div>
        )}

        {/* Optional Category Ribbon (hidden completely if category is empty) */}
        {categoryLabel && (
          <div
            className="absolute left-3 top-3 rounded-full border px-3.5 py-1 text-[11px] font-extrabold tracking-widest uppercase backdrop-blur-md shadow"
            style={{
              backgroundColor: 'var(--ld-card-bg)',
              borderColor: 'var(--ld-card-border)',
              color: 'var(--ld-accent-bright)',
            }}
          >
            {categoryLabel}
          </div>
        )}

        {/* Remaining Quota Pill: ONLY visible on Operator console, hidden on clean Viewer */}
        {!isViewerMode && prize && (
          <div
            className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[11px] font-extrabold backdrop-blur-sm ${
              prize.remainingQuota <= 0 ? 'bg-rose-600 text-white' : ''
            }`}
            style={
              prize.remainingQuota > 0
                ? {
                    backgroundColor: 'var(--ld-accent)',
                    color: 'var(--ld-accent-contrast)',
                  }
                : undefined
            }
          >
            Sisa {prize.remainingQuota} / {prize.totalQuota}
          </div>
        )}
      </div>

      {/* Prize Details */}
      <div className="p-5 space-y-4">
        <div>
          <div
            className="text-[11px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--ld-accent-bright)' }}
          >
            Hadiah Yang Diundi
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight sm:text-3xl">
            {prize?.name || 'Belum Ada Hadiah'}
          </h2>
          {!prize && (
            <p className="mt-1 text-xs" style={{ color: 'var(--ld-text-muted)' }}>
              Tambahkan hadiah melalui menu Pengaturan → Hadiah
            </p>
          )}
        </div>

        {/* Operator-only metrics & prize switcher (kept clean off Viewer) */}
        {!isViewerMode && prize && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--ld-text-muted)' }}>Progress Kuota</span>
                <span className="font-bold">
                  {prize.totalQuota - prize.remainingQuota} Terundi • {prize.remainingQuota} Tersisa
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: Math.min(prize.totalQuota, 15) }).map((_, i) => {
                  const claimed = i < prize.totalQuota - prize.remainingQuota;
                  return (
                    <span
                      key={i}
                      className={`h-2.5 flex-1 min-w-[14px] rounded-full transition-all ${
                        claimed ? 'bg-emerald-500' : 'border'
                      }`}
                      style={
                        !claimed
                          ? {
                              backgroundColor: 'var(--ld-accent-soft)',
                              borderColor: 'var(--ld-card-border)',
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 font-semibold">
                <Users className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                <span>{activePoolName ? `Pool: ${activePoolName}` : 'Peserta Eligible'}</span>
              </span>
              <span className="text-sm font-extrabold" style={{ color: 'var(--ld-accent-bright)' }}>
                {eligibleParticipants.length}{' '}
                <span className="text-xs font-normal opacity-65">/ {totalPoolParticipants}</span>
              </span>
            </div>

            {activePrizeWinners.length > 0 && (
              <div className="border-t border-white/10 pt-3">
                <div
                  className="mb-1.5 text-[10px] font-bold tracking-widest uppercase"
                  style={{ color: 'var(--ld-text-muted)' }}
                >
                  Pemenang Hadiah Ini ({activePrizeWinners.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activePrizeWinners.slice(-4).map((w) => (
                    <span
                      key={w.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span className="max-w-[130px] truncate">{w.participantName}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-white/10 pt-3">
              <label
                className="mb-1 block text-[10px] font-bold tracking-widest uppercase"
                style={{ color: 'var(--ld-text-muted)' }}
              >
                Ganti Hadiah Aktif
              </label>
              <select
                value={activePrizeId}
                onChange={(e) => onSelectPrize(e.target.value)}
                disabled={isBusy}
                className="w-full rounded-xl border px-3 py-2 text-xs font-bold outline-none cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--ld-input-bg)',
                  borderColor: 'var(--ld-card-border)',
                  color: 'var(--ld-accent-bright)',
                }}
              >
                {prizes.map((p) => {
                  const catPrefix = p.category.trim() ? `[${p.category.trim()}] ` : '';
                  return (
                    <option key={p.id} value={p.id} className="bg-slate-950 text-white">
                      {catPrefix}
                      {p.name} ({p.remainingQuota}/{p.totalQuota})
                    </option>
                  );
                })}
              </select>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
