import { DrawCount } from '../types';

const PRESET_COUNTS: DrawCount[] = [1, 2, 3, 5, 10];

interface DrawCountSelectorProps {
  value: DrawCount;
  disabled?: boolean;
  onChange: (count: DrawCount) => void;
  compact?: boolean;
}

/**
 * Shared winner-count preset selector (1, 2, 3, 5, 10).
 */
export function DrawCountSelector({
  value,
  disabled = false,
  onChange,
  compact = false,
}: DrawCountSelectorProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-0.5 rounded-xl bg-black/35 p-1"
      title="Pilih jumlah pemenang per undian"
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
    </div>
  );
}
