import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Participant, ParticipantPool } from '../types';
import { downloadParticipantTemplateXlsx } from '../utils/export';

interface ParticipantModalProps {
  isOpen: boolean;
  pools: ParticipantPool[];
  participants: Participant[];
  defaultPoolId: string;
  initialPoolId: string;
  onClose: () => void;
  onAddParticipants: (newList: Participant[], replacePoolId?: string) => void;
  onNotify: (msg: string) => void;
}

type ModalMode = 'single' | 'bulk';

export function ParticipantModal({
  isOpen,
  pools,
  participants,
  defaultPoolId,
  initialPoolId,
  onClose,
  onAddParticipants,
  onNotify,
}: ParticipantModalProps) {
  const [mode, setMode] = useState<ModalMode>('single');
  const [targetPoolId, setTargetPoolId] = useState(initialPoolId);

  // Single participant rapid entry fields
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [info, setInfo] = useState('');
  const [sessionAdded, setSessionAdded] = useState<
    { id: string; name: string; info: string }[]
  >([]);
  const [inlineNotice, setInlineNotice] = useState<{
    type: 'success' | 'warn';
    text: string;
  } | null>(null);

  // Bulk import fields
  const [bulkText, setBulkText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setTargetPoolId(initialPoolId || defaultPoolId);
    setName('');
    setInfo('');
    setSessionAdded([]);
    setInlineNotice(null);
    setBulkText('');
    setMode('single');
  }, [isOpen, initialPoolId, defaultPoolId]);

  useEffect(() => {
    if (!isOpen || mode !== 'single') return;
    const t = window.setTimeout(() => nameInputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const targetPool = pools.find((p) => p.id === targetPoolId) || pools[0];
  const resolvedPoolId = targetPool?.id || defaultPoolId;
  const targetPoolParticipants = participants.filter(
    (p) => (p.poolId || defaultPoolId) === resolvedPoolId
  );

  const deduplicateIncoming = (incoming: Participant[], replacePool: boolean) => {
    if (!skipDuplicates) return { unique: incoming, skippedCount: 0 };
    const seen = new Set(
      replacePool
        ? []
        : targetPoolParticipants.map(
            (p) => `${p.name.toLowerCase().trim()}|${p.info.toLowerCase().trim()}`
          )
    );
    const unique: Participant[] = [];
    let skippedCount = 0;

    for (const item of incoming) {
      const key = `${item.name.toLowerCase().trim()}|${item.info.toLowerCase().trim()}`;
      if (seen.has(key)) {
        skippedCount += 1;
      } else {
        seen.add(key);
        unique.push(item);
      }
    }
    return { unique, skippedCount };
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const { unique, skippedCount } = deduplicateIncoming(
      [
        {
          id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          info: info.trim(),
          poolId: resolvedPoolId,
        },
      ],
      false
    );

    if (unique.length > 0) {
      const added = unique[0];
      onAddParticipants(unique);
      setSessionAdded((prev) => [
        { id: added.id, name: added.name, info: added.info },
        ...prev,
      ]);
      setInlineNotice({
        type: 'success',
        text: `"${trimmed}" berhasil ditambahkan ke ${targetPool?.name}.`,
      });
      setName('');
      setInfo('');
      window.requestAnimationFrame(() => nameInputRef.current?.focus());
    } else if (skippedCount > 0) {
      setInlineNotice({
        type: 'warn',
        text: `"${trimmed}" sudah ada di ${targetPool?.name}.`,
      });
      window.requestAnimationFrame(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      });
    }
  };

  const handleBulkPaste = (replacePool = false) => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const parsed: Participant[] = lines
      .map((line, idx) => {
        const parts = line.includes('|')
          ? line.split('|')
          : line.includes('\t')
          ? line.split('\t')
          : [line, ''];
        const pName = (parts[0] || '').trim();
        const pInfo = parts.slice(1).join(' ').trim();
        return {
          id: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: pName,
          info: pInfo,
          poolId: resolvedPoolId,
        };
      })
      .filter((p) => p.name.length > 0);

    const { unique, skippedCount } = deduplicateIncoming(parsed, replacePool);
    if (unique.length > 0 || replacePool) {
      onAddParticipants(unique, replacePool ? resolvedPoolId : undefined);
      onNotify(
        `${unique.length} peserta ${
          replacePool ? `mengganti ${targetPool?.name}` : `ditambahkan ke ${targetPool?.name}`
        }${skippedCount > 0 ? ` (${skippedCount} duplikat dilewati)` : ''}.`
      );
      onClose();
    } else {
      onNotify(`Semua ${skippedCount} baris sudah ada di ${targetPool?.name}.`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

      const parsed: Participant[] = [];
      rows.forEach((row, idx) => {
        const keys = Object.keys(row);
        const nameKey =
          keys.find((k) => /nama|name|peserta|participant/i.test(k)) || keys[0];
        const infoKey =
          keys.find((k) => /info|flight|perusahaan|company|club|keterangan/i.test(k)) || keys[1];

        const pName = String(row[nameKey] ?? '').trim();
        const pInfo = infoKey ? String(row[infoKey] ?? '').trim() : '';

        if (pName) {
          parsed.push({
            id: `xls-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            name: pName,
            info: pInfo,
            poolId: resolvedPoolId,
          });
        }
      });

      if (parsed.length > 0) {
        const { unique, skippedCount } = deduplicateIncoming(parsed, false);
        if (unique.length > 0) onAddParticipants(unique);
        onNotify(
          `Impor ke ${targetPool?.name}: ${unique.length} ditambahkan${
            skippedCount > 0 ? `, ${skippedCount} duplikat dilewati` : ''
          }.`
        );
        onClose();
      } else {
        onNotify('Tidak ada baris nama yang valid ditemukan.');
      }
    } catch {
      onNotify('Gagal membaca file Excel/CSV.');
    }

    e.target.value = '';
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
            <UserPlus className="h-5 w-5" style={{ color: 'var(--ld-accent)' }} />
            <h3 className="text-base font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
              Tambah / Import Peserta
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Tutup modal peserta"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Clear Target Pool Indicator Banner */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs"
            style={{
              backgroundColor: 'var(--ld-accent-soft)',
              borderColor: 'var(--ld-card-border)',
            }}
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0" style={{ color: 'var(--ld-accent-bright)' }} />
              <span>
                Akan ditambahkan ke:{' '}
                <strong style={{ color: 'var(--ld-accent-bright)' }}>
                  {targetPool?.name} ({targetPoolParticipants.length} orang)
                </strong>
              </span>
            </div>

            {pools.length > 1 && (
              <select
                value={resolvedPoolId}
                onChange={(e) => setTargetPoolId(e.target.value)}
                className="rounded-lg border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white outline-none cursor-pointer"
                style={{ backgroundColor: 'var(--ld-input-bg)' }}
              >
                {pools.map((pl) => {
                  const cnt = participants.filter(
                    (p) => (p.poolId || defaultPoolId) === pl.id
                  ).length;
                  return (
                    <option key={pl.id} value={pl.id} className="bg-slate-950 text-white">
                      {pl.name} ({cnt} orang)
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-black/30 p-1">
            <button
              type="button"
              onClick={() => setMode('single')}
              className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition cursor-pointer"
              style={
                mode === 'single'
                  ? {
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }
                  : { color: 'rgba(255,255,255,0.75)' }
              }
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Tambah 1 Peserta</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition cursor-pointer"
              style={
                mode === 'bulk'
                  ? {
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }
                  : { color: 'rgba(255,255,255,0.75)' }
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Import Excel / Paste</span>
            </button>
          </div>

          {mode === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              {inlineNotice && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    inlineNotice.type === 'success'
                      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{inlineNotice.text}</span>
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold text-white/80">
                    Nama Peserta <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-[11px] text-white/45">
                    Tekan <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white/75">Enter</kbd> untuk input beruntun
                  </span>
                </div>
                <input
                  ref={nameInputRef}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                  style={{ backgroundColor: 'var(--ld-input-bg)' }}
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/80">
                  Info / Flight / Perusahaan <span className="text-white/45 font-normal">(Opsional)</span>
                </label>
                <input
                  type="text"
                  value={info}
                  onChange={(e) => setInfo(e.target.value)}
                  placeholder="Contoh: Flight A • PT Astra International"
                  className="w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                  style={{ backgroundColor: 'var(--ld-input-bg)' }}
                />
              </div>

              {sessionAdded.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white/75">
                      Berhasil ditambah sesi ini:{' '}
                      <strong style={{ color: 'var(--ld-accent-bright)' }}>
                        {sessionAdded.length} orang
                      </strong>
                    </span>
                    <span className="text-white/45">Terbaru di kiri</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sessionAdded.slice(0, 5).map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200"
                      >
                        <Check className="h-3 w-3 shrink-0" />
                        <span className="max-w-[140px] truncate">{item.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                <span className="text-[11px] text-white/45">
                  Modal tetap terbuka sampai Anda klik Selesai
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
                  >
                    Selesai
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
                    <span>Tambah (Enter)</span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={downloadParticipantTemplateXlsx}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white/90 hover:bg-white/10 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                  <span>Download Template .xlsx</span>
                </button>

                <label
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer hover:brightness-110"
                  style={{
                    backgroundColor: 'var(--ld-accent)',
                    color: 'var(--ld-accent-contrast)',
                    borderColor: 'var(--ld-accent)',
                  }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload File .xlsx / .csv</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/75">
                  Atau paste daftar dari Excel / WhatsApp (format <code style={{ color: 'var(--ld-accent-bright)' }}>Nama | Info</code>):
                </label>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`Budi Santoso | Flight A - PT Astra\nHendra Wijaya | Flight B - Mandiri`}
                  className="w-full rounded-xl border border-white/20 p-3 text-xs text-white placeholder:text-white/35 outline-none"
                  style={{ backgroundColor: 'var(--ld-input-bg)' }}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="h-4 w-4"
                  style={{ accentColor: 'var(--ld-accent)' }}
                />
                <span>Lewati nama duplikat secara otomatis</span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkPaste(true)}
                  disabled={!bulkText.trim()}
                  className="rounded-xl border border-white/25 px-3.5 py-2 text-xs font-semibold text-white/90 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  Ganti Isi Daftar Ini
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkPaste(false)}
                  disabled={!bulkText.trim()}
                  className="rounded-xl px-4 py-2 text-xs font-bold hover:brightness-110 disabled:opacity-40 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ld-accent)',
                    color: 'var(--ld-accent-contrast)',
                  }}
                >
                  + Tambahkan
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
