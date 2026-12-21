import { useCallback, useEffect, useState } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import { Check, Crop, X, ZoomIn } from 'lucide-react';
import { CropAreaPixels, getCroppedDataUrl } from '../utils/image';

export type CropTargetKind = 'prize' | 'logo' | 'title-banner' | 'backdrop';

interface ImageCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  targetKind: CropTargetKind;
  preserveTransparency: boolean;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

const ASPECT_OPTIONS: { id: string; label: string; value: number | 'natural' }[] = [
  { id: 'natural', label: 'Asli', value: 'natural' },
  { id: '1:1', label: '1:1', value: 1 },
  { id: '4:3', label: '4:3', value: 4 / 3 },
  { id: '16:9', label: '16:9', value: 16 / 9 },
  { id: '3:1', label: 'Banner 3:1', value: 3 },
];

export function ImageCropModal({
  isOpen,
  imageSrc,
  targetKind,
  preserveTransparency,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [naturalAspect, setNaturalAspect] = useState(16 / 9);
  const [aspectKey, setAspectKey] = useState<string>('16:9');
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropAreaPixels | null>(null);
  const [saving, setSaving] = useState(false);

  // Set sensible default aspect ratio per target kind
  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setCrop({ x: 0, y: 0 });
    setZoom(1);

    if (targetKind === 'logo') setAspectKey('natural');
    else if (targetKind === 'title-banner') setAspectKey('3:1');
    else if (targetKind === 'prize') setAspectKey('16:9');
    else setAspectKey('16:9');

    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) {
        setNaturalAspect(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc, targetKind]);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  if (!isOpen || !imageSrc) return null;

  const selectedOption = ASPECT_OPTIONS.find((o) => o.id === aspectKey) || ASPECT_OPTIONS[0];
  const numericAspect =
    selectedOption.value === 'natural' ? naturalAspect : selectedOption.value;

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setSaving(true);
    try {
      const maxWidth =
        targetKind === 'backdrop' ? 1600 : targetKind === 'title-banner' ? 1100 : 760;
      const result = await getCroppedDataUrl(imageSrc, croppedAreaPixels, {
        maxWidth,
        maxHeight: targetKind === 'backdrop' ? 1000 : 760,
        preserveTransparency,
        quality: 0.82,
      });
      onConfirm(result);
    } finally {
      setSaving(false);
    }
  };

  const titleByKind: Record<CropTargetKind, string> = {
    prize: 'Crop & Resize Foto Hadiah',
    logo: 'Crop & Resize Logo Acara',
    'title-banner': 'Crop & Resize Gambar Judul / Banner',
    backdrop: 'Crop & Resize Backdrop Panggung',
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--ld-drawer-bg)',
          borderColor: 'var(--ld-card-border)',
          color: 'var(--ld-text-main)',
        }}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Crop className="h-5 w-5" style={{ color: 'var(--ld-accent)' }} />
            <h3 className="text-base font-bold" style={{ color: 'var(--ld-accent-bright)' }}>
              {titleByKind[targetKind]}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Crop Canvas Area */}
        <div className="relative h-[320px] sm:h-[380px] w-full bg-black/70">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={numericAspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        {/* Controls */}
        <div className="space-y-4 border-t border-white/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-white/70">Rasio:</span>
              {ASPECT_OPTIONS.map((opt) => {
                const active = aspectKey === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAspectKey(opt.id)}
                    className="rounded-lg border px-2.5 py-1 text-xs font-bold transition cursor-pointer"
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
                    {targetKind === 'prize' && opt.id === '16:9'
                      ? '16:9 (Sesuai Layar Panggung)'
                      : opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 min-w-[180px]">
              <ZoomIn className="h-4 w-4 text-white/70" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full cursor-pointer"
                style={{ accentColor: 'var(--ld-accent)' }}
              />
              <span className="w-10 text-right text-xs font-mono text-white/80">
                {zoom.toFixed(1)}x
              </span>
            </div>
          </div>

          {targetKind === 'prize' && (
            <div className="text-[11px] text-white/60">
              Rasio <strong style={{ color: 'var(--ld-accent-bright)' }}>16:9</strong> sama persis dengan frame foto hadiah di layar viewer panggung agar tidak terpotong atau gepeng.
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold hover:brightness-110 disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: 'var(--ld-accent)',
                color: 'var(--ld-accent-contrast)',
              }}
            >
              <Check className="h-4 w-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Hasil Crop'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
