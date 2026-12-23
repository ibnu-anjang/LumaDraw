import { useEffect, useState } from 'react';
import { DrawCount } from '../types';
import { clampDrawCount } from '../utils/draw';

const PRESET_COUNTS: DrawCount[] = [1, 2, 3, 5, 10];

interface DrawCountSelectorProps {
  value: DrawCount;
  disabled?: boolean;
  onChange: (count: DrawCount) => void;
  compact?: boolean;
}

/**
 * Shared winner-count selector with presets (1, 2, 3, 5, 10) + custom "Pilihan" input.
 */
export function DrawCountSelector({
  value,
  disabled = false,
  onChange,
  compact = false,
}: DrawCountSelectorProps) {
  const [draft, setDraft] = useState<string>(String(value));
  const isPreset = PRESET_COUNTS.includes(value);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commitDraft = () => {
    const parsed = Number(draft);
    const clamped = clampDrawCount(parsed, 50);
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-0.5 rounded-xl bg-black/35 p-1"
      title="Pilih jumlah pemenang per undian (atau isi angka Pilihan)"
    >
      <span className="px-1.5 text-[11px] font-semibold opacity-75">Tarik:</span>
      {PRESET_COUNTS.map((cnt) => {
        const active = value === cnt;
        return (
          <button
            key={cnt}
            type="button"
            disabled={disabled}
            onClick={() => onChange(cnt)}
            className={`rounded-lg ${
              compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
            } text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
              active ? 'bg-white/20 ring-1' : 'opacity-75 hover:opacity-100'
            }`}
            style={
              active
                ? { color: 'var(--ld-accent-bright)', borderColor: 'var(--ld-accent)' }
                : undefined
            }
          >
            {cnt}
          </button>
        );
      })}

      {/* Custom Winner Count ("Pemenang Pilihan") */}
      <label
        className={`ml-0.5 inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-bold transition ${
          !isPreset ? 'bg-white/20 ring-1' : 'border-white/15 bg-black/25 opacity-85'
        }`}
        style={
          !isPreset
            ? { borderColor: 'var(--ld-accent)', color: 'var(--ld-accent-bright)' }
            : undefined
        }
        title="Jumlah pemenang pilihan (ketik 1–50)"
      >
        <span className="text-[10px] opacity-80">Pilihan:</span>
        <input
          type="number"
          min={1}
          max={50}
          disabled={disabled}
          value={draft}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            const num = Number(raw);
            if (Number.isFinite(num) && num >= 1 && num <= 50) {
              onChange(Math.floor(num));
            }
          }}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitDraft();
              (e.target as HTMLInputElement).blur();
            }
          }}
          aria-label="Jumlah pemenang pilihan"
          className="w-9 bg-transparent text-center font-mono text-xs font-extrabold outline-none disabled:opacity-50"
          style={{ color: 'var(--ld-accent-bright)' }}
        />
      </label>
    </div>
  );
}
