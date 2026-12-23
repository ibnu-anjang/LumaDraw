import { useEffect } from 'react';
import {
  Award,
  BookOpen,
  Disc,
  Download,
  ExternalLink,
  HelpCircle,
  Keyboard,
  Monitor,
  Palette,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Space', desc: 'Mulai undian untuk hadiah aktif' },
  { key: 'R', desc: 'Kocok Lagi (mengundi sisa slot / pengganti hangus)' },
  { key: 'A', desc: 'Tampilkan semua pemenang sah hadiah ini / fokus kocokan terakhir' },
  { key: 'W', desc: 'Buka / tutup Rekap Pemenang (tersinkron ke Viewer)' },
  { key: 'O', desc: 'Buka / tutup panel Pengaturan (Tampilan, Peserta, Hadiah & Backup)' },
  { key: 'H', desc: 'Buka / tutup panel Riwayat & Ekspor (.XLSX, .CSV, Salin WA)' },
  { key: 'V', desc: 'Toggle Mode Penonton (sembunyikan tombol di layar yang sama)' },
  { key: 'F / F11', desc: 'Masuk / keluar mode Fullscreen' },
  { key: '?', desc: 'Buka / tutup panduan penggunaan ini' },
];

export function HelpModal({ isOpen, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Pemakaian LumaDraw"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 shadow-2xl animate-winner-pop"
        style={{
          backgroundColor: 'var(--ld-drawer-bg)',
          borderColor: 'var(--ld-accent)',
          color: 'var(--ld-text-main)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 border-b px-6 py-4"
          style={{ borderColor: 'var(--ld-card-border)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: 'var(--ld-accent-soft)',
                borderColor: 'var(--ld-card-border)',
                color: 'var(--ld-accent-bright)',
              }}
            >
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-champagne">
                Panduan &amp; Informasi LumaDraw
              </h2>
              <p className="text-xs" style={{ color: 'var(--ld-text-muted)' }}>
                Ringkasan alur cepat, fitur panggung, dual-screen, dan shortcut operator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 p-2 hover:bg-white/10 transition cursor-pointer"
            aria-label="Tutup panduan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs sm:text-sm">
          {/* Quick Start Flow */}
          <section className="space-y-3">
            <div
              className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase"
              style={{ color: 'var(--ld-accent)' }}
            >
              <BookOpen className="h-4 w-4" />
              <span>Alur Cepat Hari-H Acara (4 Langkah)</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  step: '1. Siapkan Data Acara',
                  body: 'Buka Pengaturan (O) → tab Peserta untuk tambah manual atau import Excel (.xlsx/.csv), lalu tab Hadiah untuk atur kuota & foto hadiah.',
                  icon: Users,
                },
                {
                  step: '2. Atur Tema & Branding',
                  body: 'Di Pengaturan → Tampilan & Acara, pilih tema (termasuk Pondok Indah Golf Orange & Putih), upload logo acara, banner judul, atau backdrop.',
                  icon: Palette,
                },
                {
                  step: '3. Hubungkan Proyektor / LED',
                  body: 'Klik "Layar Viewer" untuk membuka jendela bersih (?view=stage), geser ke layar proyektor, lalu tekan F / F11 untuk fullscreen.',
                  icon: ExternalLink,
                },
                {
                  step: '4. Undi & Verifikasi Pemenang',
                  body: 'Pilih mode Slot Drum atau Spinning Wheel, tentukan jumlah tarikan (1/2/3/5/10), lalu tekan Space untuk mulai mengundi.',
                  icon: Award,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border p-4 space-y-1.5"
                    style={{
                      backgroundColor: 'var(--ld-card-bg)',
                      borderColor: 'var(--ld-card-border)',
                    }}
                  >
                    <div
                      className="flex items-center gap-2 font-bold"
                      style={{ color: 'var(--ld-accent-bright)' }}
                    >
                      <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--ld-accent)' }} />
                      <span>{item.step}</span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ld-text-muted)' }}>
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Feature Highlights */}
          <section className="space-y-3">
            <div
              className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase"
              style={{ color: 'var(--ld-accent)' }}
            >
              <Sparkles className="h-4 w-4" />
              <span>Penjelasan Fitur Penting</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              <div
                className="rounded-2xl border p-3.5 space-y-1"
                style={{ backgroundColor: 'var(--ld-card-bg)', borderColor: 'var(--ld-card-border)' }}
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
                  <Disc className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                  <span>Pemenang Pilihan / Titipan per Hadiah</span>
                </div>
                <p style={{ color: 'var(--ld-text-muted)' }}>
                  Di <strong>Pengaturan → Hadiah → Edit/Tambah Hadiah</strong>, panitia bisa mencari nama peserta atau langsung mengetik nama <strong>Pemenang Pilihan</strong> khusus untuk hadiah terkait (tetap tampil natural lewat animasi normal).
                </p>
              </div>

              <div
                className="rounded-2xl border p-3.5 space-y-1"
                style={{ backgroundColor: 'var(--ld-card-bg)', borderColor: 'var(--ld-card-border)' }}
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
                  <RotateCcw className="h-3.5 w-3.5 text-rose-500" />
                  <span>Hanguskan &amp; Kocok Lagi</span>
                </div>
                <p style={{ color: 'var(--ld-text-muted)' }}>
                  Jika pemenang tidak hadir di ballroom, klik <strong>Hanguskan</strong> pada nama terkait lalu klik <strong>Kocok Lagi (R)</strong> untuk mengundi penggantinya saja tanpa mengulang semua.
                </p>
              </div>

              <div
                className="rounded-2xl border p-3.5 space-y-1"
                style={{ backgroundColor: 'var(--ld-card-bg)', borderColor: 'var(--ld-card-border)' }}
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
                  <Monitor className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                  <span>Dual-Screen vs Duplicate Display</span>
                </div>
                <p style={{ color: 'var(--ld-text-muted)' }}>
                  Pakai tombol <strong>Layar Viewer</strong> untuk <em>Extended Display</em> (laptop pegang kontrol, LED hanya tampil panggung bersih). Tekan <strong>V</strong> bila memakai proyektor <em>Duplicate</em>.
                </p>
              </div>

              <div
                className="rounded-2xl border p-3.5 space-y-1"
                style={{ backgroundColor: 'var(--ld-card-bg)', borderColor: 'var(--ld-card-border)' }}
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
                  <Download className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                  <span>Offline &amp; Backup Data JSON</span>
                </div>
                <p style={{ color: 'var(--ld-text-muted)' }}>
                  Seluruh data tersimpan otomatis di browser (<code>localStorage</code>) dan tetap jalan 100% tanpa internet. Gunakan <strong>Backup &amp; Restore (.json)</strong> di Pengaturan untuk cadangan antar laptop.
                </p>
              </div>
            </div>
          </section>

          {/* Keyboard Shortcuts */}
          <section className="space-y-3">
            <div
              className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase"
              style={{ color: 'var(--ld-accent)' }}
            >
              <Keyboard className="h-4 w-4" />
              <span>Shortcut Keyboard Operator</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SHORTCUTS.map((sc) => (
                <div
                  key={sc.key}
                  className="flex items-center gap-3 rounded-xl border px-3 py-2 text-xs"
                  style={{
                    backgroundColor: 'var(--ld-card-bg)',
                    borderColor: 'var(--ld-card-border)',
                  }}
                >
                  <kbd
                    className="shrink-0 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold"
                    style={{
                      backgroundColor: 'var(--ld-accent-soft)',
                      borderColor: 'var(--ld-card-border)',
                      color: 'var(--ld-accent-bright)',
                    }}
                  >
                    {sc.key}
                  </kbd>
                  <span style={{ color: 'var(--ld-text-muted)' }}>{sc.desc}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3.5 text-xs"
          style={{ borderColor: 'var(--ld-card-border)', color: 'var(--ld-text-muted)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span>
              <strong style={{ color: 'var(--ld-accent-bright)' }}>LumaDraw</strong> • Dual-Screen Lucky Draw Console (100% Client-Side &amp; Offline-Ready)
            </span>
            <span
              className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold"
              style={{
                backgroundColor: 'var(--ld-accent-soft)',
                borderColor: 'var(--ld-card-border)',
                color: 'var(--ld-accent-bright)',
              }}
              title="Versi & build aktif"
            >
              v{typeof __LUMADRAW_APP_VERSION__ !== 'undefined' ? __LUMADRAW_APP_VERSION__ : '1.3.0'} (
              {typeof __LUMADRAW_GIT_REV__ !== 'undefined' ? __LUMADRAW_GIT_REV__ : 'dev'})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-1.5 text-xs font-bold transition hover:brightness-110 cursor-pointer"
            style={{
              backgroundColor: 'var(--ld-accent)',
              color: 'var(--ld-accent-contrast)',
            }}
          >
            Mengerti, Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
