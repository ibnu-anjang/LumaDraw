import { useEffect, useMemo, useState } from 'react';
import { Check, Gift, Image as ImageIcon, Plus, RefreshCw, Sparkles, Target, Trash2, Users, X } from 'lucide-react';
import { Participant, ParticipantPool, Prize } from '../types';

const CATEGORY_QUICK_TAGS = [
  'Grand Prize',
  'Doorprize',
  'Voucher',
  'Merchandise',
  'VIP',
] as const;

function suggestCategoryFromName(name: string): string | null {
  const lower = name.toLowerCase();
  if (!lower.trim()) return null;
  if (/voucher|tiket|ticket|hotel|menginap|green fee|kupon/.test(lower)) return 'Voucher';
  if (/grand|utama|mobil|motor|umrah|emas|gold|ev\b/.test(lower)) return 'Grand Prize';
  if (/merch|kaos|jersey|topi|tumbler|tas|bag|stick|golf/.test(lower)) return 'Merchandise';
  if (/vip|eksklusif|exclusive/.test(lower)) return 'VIP';
  return null;
}

interface PrizeFormModalProps {
  isOpen: boolean;
  editingPrize: Prize | null;
  pools: ParticipantPool[];
  participants: Participant[];
  defaultPoolId: string;
  draftImageUrl: string;
  onDraftImageChange: (url: string) => void;
  onRequestCropPhoto: (file: File) => void;
  onEnsureParticipant: (name: string, info: string, poolId: string) => string;
  onClose: () => void;
  onSave: (data: {
    name: string;
    category: string;
    totalQuota: number;
    poolId: string;
    imageUrl?: string;
    presetWinnerIds?: string[];
  }) => void;
}

export function PrizeFormModal({
  isOpen,
  editingPrize,
  pools,
  participants,
  defaultPoolId,
  draftImageUrl,
  onDraftImageChange,
  onRequestCropPhoto,
  onEnsureParticipant,
  onClose,
  onSave,
}: PrizeFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [totalQuota, setTotalQuota] = useState(1);
  const [poolId, setPoolId] = useState(defaultPoolId);
  const [useCustomPool, setUseCustomPool] = useState(false);
  const [presetWinnerIds, setPresetWinnerIds] = useState<string[]>([]);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetInfoInput, setPresetInfoInput] = useState('');
  const [presetSearch, setPresetSearch] = useState('');
  const [previewFit, setPreviewFit] = useState<'cover' | 'contain'>('cover');

  useEffect(() => {
    setPreviewFit('cover');
  }, [draftImageUrl]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingPrize) {
      setName(editingPrize.name);
      setCategory(editingPrize.category);
      setTotalQuota(editingPrize.totalQuota);
      const pid = editingPrize.poolId || defaultPoolId;
      setPoolId(pid);
      setUseCustomPool(pid !== defaultPoolId);
      setPresetWinnerIds(editingPrize.presetWinnerIds || []);
    } else {
      setName('');
      setCategory('');
      setTotalQuota(1);
      setPoolId(defaultPoolId);
      setUseCustomPool(false);
      setPresetWinnerIds([]);
    }
    setPresetNameInput('');
    setPresetInfoInput('');
    setPresetSearch('');
  }, [isOpen, editingPrize, defaultPoolId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const suggestedCategory = useMemo(() => {
    const sug = suggestCategoryFromName(name);
    if (!sug || category.trim().toLowerCase() === sug.toLowerCase()) return null;
    return sug;
  }, [name, category]);

  if (!isOpen) return null;

  const getPoolCount = (pid: string) =>
    participants.filter((p) => (p.poolId || defaultPoolId) === pid).length;

  const defaultPool = pools.find((p) => p.id === defaultPoolId) || pools[0];
  const effectivePoolId = useCustomPool && pools.length > 1 ? poolId : defaultPoolId;

  const poolParticipants = participants.filter(
    (p) => (p.poolId || defaultPoolId) === effectivePoolId
  );

  const participantMap = new Map(participants.map((p) => [p.id, p]));
  const presetSet = new Set(presetWinnerIds);
  const availablePresetCandidates = poolParticipants.filter((p) => {
    if (presetSet.has(p.id)) return false;
    const q = presetSearch.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.info.toLowerCase().includes(q);
  });

  const handleAddTypedPresetWinner = () => {
    const cleanName = presetNameInput.trim();
    if (!cleanName) return;
    const id = onEnsureParticipant(cleanName, presetInfoInput.trim(), effectivePoolId);
    setPresetWinnerIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setPresetNameInput('');
    setPresetInfoInput('');
  };

  const handleSelectExistingPreset = (id: string) => {
    if (!id) return;
    setPresetWinnerIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRemovePreset = (id: string) => {
    setPresetWinnerIds((prev) => prev.filter((item) => item !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      category: category.trim(),
      totalQuota: Math.max(1, Math.floor(totalQuota || 1)),
      poolId: effectivePoolId,
      imageUrl: draftImageUrl || undefined,
      presetWinnerIds: presetWinnerIds.length > 0 ? presetWinnerIds : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border shadow-2xl glow-gold"
        style={{
          backgroundColor: 'var(--ld-drawer-bg)',
          borderColor: 'var(--ld-card-border)',
          color: 'var(--ld-text-main)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Gift className="h-5 w-5" style={{ color: 'var(--ld-accent)' }} />
            <h3 className="text-base font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
              {editingPrize ? 'Edit Hadiah' : 'Tambah Hadiah Baru'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Tutup modal hadiah"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Nama Hadiah */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-white/80">
              Nama Hadiah <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Voucher Menginap Resort / Stick Golf Titleist"
              className="w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-white/50"
              style={{ backgroundColor: 'var(--ld-input-bg)' }}
              required
              autoFocus
            />
          </div>

          {/* Kategori Opsional + Quick Tags */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white/80">
              Kategori <span className="text-white/45 font-normal">(Opsional — kosongkan jika tidak perlu)</span>
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ketik kategori atau pilih tag cepat di bawah"
              className="w-full rounded-xl border border-white/20 px-3.5 py-2 text-xs outline-none focus:border-white/50"
              style={{
                backgroundColor: 'var(--ld-input-bg)',
                color: 'var(--ld-accent-bright)',
              }}
            />

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {CATEGORY_QUICK_TAGS.map((tag) => {
                const active = category.trim() === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setCategory(active ? '' : tag)}
                    className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--ld-accent)',
                            color: 'var(--ld-accent-contrast)',
                            borderColor: 'var(--ld-accent)',
                          }
                        : {
                            borderColor: 'rgba(255,255,255,0.18)',
                            backgroundColor: 'rgba(255,255,255,0.05)',
                            color: 'rgba(255,255,255,0.85)',
                          }
                    }
                  >
                    {tag}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCategory('')}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  category.trim() === ''
                    ? 'border-white/45 bg-white/15 text-white'
                    : 'border-white/15 bg-transparent text-white/55 hover:text-white'
                }`}
              >
                Tanpa Kategori
              </button>
            </div>

            {suggestedCategory && (
              <button
                type="button"
                onClick={() => setCategory(suggestedCategory)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  Saran kategori: <strong>{suggestedCategory}</strong> (Klik untuk pakai)
                </span>
              </button>
            )}
          </div>

          {/* Kuota & Foto Hadiah + Preview Hasil Crop */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1.5 block text-xs font-semibold text-white/80">
                Kuota Pemenang
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={totalQuota}
                onChange={(e) => setTotalQuota(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-xl border border-white/20 px-3 py-2 text-sm font-bold outline-none"
                style={{
                  backgroundColor: 'var(--ld-input-bg)',
                  color: 'var(--ld-accent-bright)',
                }}
              />
            </div>

            <div className="sm:col-span-8">
              <label className="mb-1.5 block text-xs font-semibold text-white/80">
                Foto Hadiah <span className="text-white/45 font-normal">(Opsional)</span>
              </label>
              {!draftImageUrl ? (
                <label
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-2.5 text-xs font-bold transition hover:brightness-110 cursor-pointer"
                  style={{
                    borderColor: 'var(--ld-card-border)',
                    backgroundColor: 'var(--ld-accent-soft)',
                    color: 'var(--ld-accent-bright)',
                  }}
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Upload &amp; Crop Foto Hadiah</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onRequestCropPhoto(f);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="text-[11px] font-medium text-emerald-300 pt-2">
                  ✓ Foto siap ditampilkan (lihat preview di bawah)
                </div>
              )}
            </div>
          </div>

          {/* Clear Cropped Photo Preview Box */}
          {draftImageUrl && (
            <div className="rounded-2xl border border-white/15 bg-black/30 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: 'var(--ld-accent-bright)' }}
                >
                  Preview foto hadiah
                </span>
                <div className="flex items-center gap-2">
                  <label
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/15 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Ganti / Crop Ulang</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onRequestCropPhoto(f);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onDraftImageChange('')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              </div>

              <div
                className="aspect-video w-full overflow-hidden rounded-xl border border-white/15"
                style={{
                  background:
                    'radial-gradient(circle at 30% 25%, var(--ld-accent-soft) 0%, transparent 55%), linear-gradient(145deg, var(--ld-bg-top) 0%, var(--ld-bg-mid) 60%, var(--ld-bg-bot) 100%)',
                }}
              >
                <img
                  src={draftImageUrl}
                  alt="Preview foto hadiah"
                  onLoad={(e) => {
                    const { naturalWidth, naturalHeight } = e.currentTarget;
                    if (naturalWidth && naturalHeight) {
                      const ratio = naturalWidth / naturalHeight;
                      setPreviewFit(Math.abs(ratio - 16 / 9) <= 0.12 ? 'cover' : 'contain');
                    }
                  }}
                  className={`h-full w-full ${
                    previewFit === 'cover' ? 'object-cover' : 'object-contain p-1.5'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Anti-Confusion Participant Source Selector */}
          <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
                <Users className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                <span>
                  Sumber Peserta:{' '}
                  <strong style={{ color: 'var(--ld-accent-bright)' }}>
                    {useCustomPool && pools.length > 1
                      ? `${pools.find((p) => p.id === effectivePoolId)?.name || 'Semua Peserta'} (${getPoolCount(effectivePoolId)} orang)`
                      : `${defaultPool?.name || 'Semua Peserta'} (${getPoolCount(defaultPoolId)} orang)`}
                  </strong>
                </span>
              </div>

              {pools.length > 1 && (
                <label className="inline-flex items-center gap-1.5 text-[11px] text-white/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomPool}
                    onChange={(e) => {
                      setUseCustomPool(e.target.checked);
                      if (!e.target.checked) setPoolId(defaultPoolId);
                    }}
                    className="h-3.5 w-3.5"
                    style={{ accentColor: 'var(--ld-accent)' }}
                  />
                  <span>Gunakan daftar khusus</span>
                </label>
              )}
            </div>

            {pools.length > 1 && useCustomPool && (
              <select
                value={poolId}
                onChange={(e) => setPoolId(e.target.value)}
                className="w-full rounded-xl border border-white/20 px-3 py-2 text-xs font-bold text-white outline-none cursor-pointer"
                style={{ backgroundColor: 'var(--ld-input-bg)' }}
              >
                {pools.map((pl) => (
                  <option key={pl.id} value={pl.id} className="bg-slate-950 text-white">
                    {pl.name} ({getPoolCount(pl.id)} orang)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Pemenang Pilihan / Titipan per Hadiah (Opsional, rahasia di operator) */}
          <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Target className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                <span>
                  Pemenang Pilihan / Titipan{' '}
                  <span className="font-normal opacity-60">(Opsional — urutan sesuai antrean)</span>
                </span>
              </div>
              {presetWinnerIds.length > 0 && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--ld-accent-soft)',
                    color: 'var(--ld-accent-bright)',
                  }}
                >
                  {presetWinnerIds.length} terpilih
                </span>
              )}
            </div>

            {presetWinnerIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {presetWinnerIds.map((pid, idx) => {
                  const person = participantMap.get(pid);
                  return (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--ld-card-bg)',
                        borderColor: 'var(--ld-card-border)',
                        color: 'var(--ld-accent-bright)',
                      }}
                    >
                      <span className="font-mono text-[10px] opacity-70">#{idx + 1}</span>
                      <span>{person ? person.name : 'Peserta terhapus'}</span>
                      {person?.info && (
                        <span className="max-w-[100px] truncate opacity-60">({person.info})</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePreset(pid)}
                        className="rounded p-0.5 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        title="Hapus dari daftar pilihan"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Quick Type Name Directly */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTypedPresetWinner();
                  }
                }}
                placeholder="Ketik langsung nama pemenang..."
                className="sm:col-span-5 rounded-xl border border-white/15 px-3 py-1.5 text-xs outline-none"
                style={{ backgroundColor: 'var(--ld-input-bg)' }}
              />
              <input
                type="text"
                value={presetInfoInput}
                onChange={(e) => setPresetInfoInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTypedPresetWinner();
                  }
                }}
                placeholder="Info / Flight (opsional)"
                className="sm:col-span-4 rounded-xl border border-white/15 px-3 py-1.5 text-xs outline-none"
                style={{ backgroundColor: 'var(--ld-input-bg)' }}
              />
              <button
                type="button"
                onClick={handleAddTypedPresetWinner}
                disabled={!presetNameInput.trim()}
                className="sm:col-span-3 inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition hover:brightness-110 disabled:opacity-40 cursor-pointer"
                style={{
                  backgroundColor: 'var(--ld-accent-soft)',
                  borderColor: 'var(--ld-card-border)',
                  color: 'var(--ld-accent-bright)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah</span>
              </button>
            </div>

            {/* Or Pick Existing Participant */}
            {poolParticipants.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder="Cari peserta yang sudah ada..."
                  className="w-44 rounded-xl border border-white/15 px-2.5 py-1.5 text-[11px] outline-none"
                  style={{ backgroundColor: 'var(--ld-input-bg)' }}
                />
                <select
                  value=""
                  onChange={(e) => handleSelectExistingPreset(e.target.value)}
                  className="flex-1 min-w-[180px] rounded-xl border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold outline-none cursor-pointer"
                  style={{ backgroundColor: 'var(--ld-input-bg)' }}
                >
                  <option value="" className="bg-slate-950 text-white">
                    -- Atau pilih dari daftar peserta ({availablePresetCandidates.length}) --
                  </option>
                  {availablePresetCandidates.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-950 text-white">
                      {p.name}
                      {p.info ? ` (${p.info})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <p className="text-[10px] leading-relaxed opacity-65">
              Nama di atas otomatis dimenangkan lewat animasi normal (tidak tampil sebagai titipan di layar penonton). Jika nama belum ada di daftar peserta, sistem otomatis menambahkannya ke pool hadiah ini.
            </p>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold hover:brightness-110 cursor-pointer"
              style={{
                backgroundColor: 'var(--ld-accent)',
                color: 'var(--ld-accent-contrast)',
              }}
            >
              <Check className="h-4 w-4" />
              <span>{editingPrize ? 'Simpan Perubahan' : 'Simpan Hadiah'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
