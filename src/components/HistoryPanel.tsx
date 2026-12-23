import { useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, History, RotateCcw, X } from 'lucide-react';
import { DrawRecord } from '../types';
import {
  copyHistoryForWhatsApp,
  exportHistoryToCsv,
  exportHistoryToXlsx,
} from '../utils/export';

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  history: DrawRecord[];
  eventTitle: string;
  onForfeitRecord?: (recordId: string) => void;
}

export function HistoryPanel({
  isOpen,
  onClose,
  history,
  eventTitle,
  onForfeitRecord,
}: HistoryPanelProps) {
  const [copied, setCopied] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const validCount = history.filter((h) => h.status === 'Sah').length;
  const forfeitCount = history.filter((h) => h.status === 'Hangus').length;

  const handleCopyWhatsApp = async () => {
    if (history.length === 0) return;
    const ok = await copyHistoryForWhatsApp(history, eventTitle);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <aside
      className="fixed inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l shadow-2xl backdrop-blur-md lg:static lg:z-10 lg:h-full lg:w-88 xl:w-96 lg:shrink-0"
      style={{
        backgroundColor: 'var(--ld-drawer-bg)',
        borderColor: 'var(--ld-card-border)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5" style={{ color: 'var(--ld-accent)' }} />
          <div>
            <h2
              className="text-sm font-bold tracking-wide uppercase"
              style={{ color: 'var(--ld-accent-bright)' }}
            >
              Riwayat Pemenang
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--ld-text-muted)' }}>
              {validCount} Sah{forfeitCount > 0 ? ` • ${forfeitCount} Hangus` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 opacity-70 hover:bg-white/10 hover:opacity-100 transition cursor-pointer"
          title="Tutup Riwayat (H)"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 1-Click Export Bar */}
      <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-black/20 px-4 py-3">
        <button
          type="button"
          disabled={history.length === 0}
          onClick={() => void exportHistoryToXlsx(history, eventTitle)}
          className="flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-bold transition hover:brightness-110 disabled:opacity-35 cursor-pointer"
          style={{
            borderColor: 'var(--ld-card-border)',
            backgroundColor: 'var(--ld-accent-soft)',
            color: 'var(--ld-accent-bright)',
          }}
          title="Ekspor ke Excel (.xlsx)"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>.XLSX</span>
        </button>

        <button
          type="button"
          disabled={history.length === 0}
          onClick={() => void exportHistoryToCsv(history, eventTitle)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-[11px] font-bold hover:bg-white/10 transition disabled:opacity-35 cursor-pointer"
          title="Ekspor ke CSV"
        >
          <Download className="h-3.5 w-3.5" />
          <span>.CSV</span>
        </button>

        <button
          type="button"
          disabled={history.length === 0}
          onClick={handleCopyWhatsApp}
          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-bold transition disabled:opacity-35 cursor-pointer ${
            copied
              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
          }`}
          title="Salin ringkasan untuk WhatsApp Panitia"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Tersalin!' : 'Salin WA'}</span>
        </button>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {history.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 p-6 text-center">
            <History className="mb-2 h-8 w-8 opacity-40" style={{ color: 'var(--ld-accent)' }} />
            <p className="text-xs font-medium" style={{ color: 'var(--ld-text-muted)' }}>
              Belum ada pemenang yang tercatat.
            </p>
            <p className="mt-1 text-[11px] opacity-65" style={{ color: 'var(--ld-text-muted)' }}>
              Hasil undian akan tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          [...history].reverse().map((record) => {
            const isForfeited = record.status === 'Hangus';
            return (
              <div
                key={record.id}
                className={`rounded-2xl border p-3.5 transition ${
                  isForfeited ? 'border-rose-500/35 bg-rose-500/10 opacity-70' : ''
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
                  <div className="flex items-center gap-2 font-mono" style={{ color: 'var(--ld-accent)' }}>
                    <span className="font-bold">#{record.sequence}</span>
                    <span className="opacity-45">•</span>
                    <span style={{ color: 'var(--ld-text-muted)' }}>{record.timestamp}</span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isForfeited
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                    }`}
                  >
                    {record.status}
                  </span>
                </div>

                <div
                  className={`mt-1.5 text-sm font-bold ${
                    isForfeited ? 'line-through opacity-60' : ''
                  }`}
                  style={!isForfeited ? { color: 'var(--ld-accent-bright)' } : undefined}
                >
                  {record.participantName}
                </div>

                {record.participantInfo && (
                  <div className="text-xs" style={{ color: 'var(--ld-text-muted)' }}>
                    {record.participantInfo}
                  </div>
                )}

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-1.5 text-[11px]">
                  <span className="truncate font-medium" style={{ color: 'var(--ld-accent)' }}>
                    🎁 {record.prizeName}
                  </span>
                  {!isForfeited && onForfeitRecord && (
                    confirmingId === record.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onForfeitRecord(record.id);
                            setConfirmingId(null);
                          }}
                          className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                        >
                          Yakin Hangus?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75 hover:bg-white/20 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(record.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-rose-300/75 hover:bg-rose-500/20 hover:text-rose-200 transition cursor-pointer"
                        title="Hanguskan pemenang ini & kembalikan kuota hadiah"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Hanguskan</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
