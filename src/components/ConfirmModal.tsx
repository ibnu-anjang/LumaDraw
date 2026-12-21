import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'gold';
  requireVerification?: boolean;
  verificationLabel?: string;
  warningNote?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger',
  requireVerification = false,
  verificationLabel = 'Saya yakin ingin menghapus data ini',
  warningNote,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setVerified(false);
      return;
    }
    setVerified(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isConfirmDisabled = requireVerification && !verified;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl border p-6 shadow-2xl glow-gold"
        style={{
          backgroundColor: 'var(--ld-drawer-bg)',
          borderColor: 'var(--ld-card-border)',
          color: 'var(--ld-text-main)',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                variant === 'danger'
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F3E5AB]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-[#F8F5EE]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-[#F8F5EE]/60 hover:bg-white/10 hover:text-white transition"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#F8F5EE]/85">{message}</p>

        {warningNote && (
          <div className="mt-3 rounded-xl border border-rose-500/35 bg-rose-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200">
            {warningNote}
          </div>
        )}

        {requireVerification && (
          <label className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs font-semibold text-white/90 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="h-4 w-4 shrink-0 cursor-pointer accent-rose-500"
            />
            <span>{verificationLabel}</span>
          </label>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-[#F8F5EE]/85 hover:bg-white/10 transition cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isConfirmDisabled}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              isConfirmDisabled
                ? 'cursor-not-allowed opacity-40'
                : 'cursor-pointer'
            } ${
              variant === 'danger'
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-gradient-to-r from-[#D4AF37] to-[#B58E24] text-[#041B11] hover:brightness-110'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
