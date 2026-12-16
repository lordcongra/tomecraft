import { useState, type ChangeEvent, type MouseEvent } from 'react';
import { Minus, Plus } from 'lucide-react';
import '@/components/ui/ui.css';

export interface NumberSpinnerProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

function clampAndRound(val: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, val));
  if (step < 1) {
    return Math.round(clamped * 100) / 100;
  }
  return clamped;
}

export function NumberSpinner({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  disabled = false,
  compact = false,
  className = '',
  ariaLabel,
}: NumberSpinnerProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const displayText = draft !== null ? draft : String(value);
  const charLength = Math.max(2, displayText.length);

  const handleStep = (direction: -1 | 1) => (e: MouseEvent<HTMLButtonElement>) => {
    const multiplier = e.shiftKey ? 10 : 1;
    const delta = direction * multiplier * step;
    setDraft(null);
    onChange(clampAndRound(value + delta, min, max, step));
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);

    if (raw === '' || raw === '-') {
      return;
    }

    const parsed = step < 1 ? Number.parseFloat(raw) : Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onChange(clampAndRound(parsed, min, max, step));
    }
  };

  const handleBlur = () => {
    setDraft(null);
  };

  const classes = ['number-spinner', compact ? 'number-spinner--compact' : '', className]
    .filter(Boolean)
    .join(' ');

  const iconSize = compact ? 12 : 14;

  return (
    <div className={classes}>
      <button
        type="button"
        className="number-spinner__button"
        onClick={handleStep(-1)}
        disabled={disabled || value <= min}
        aria-label={ariaLabel ? `Decrease ${ariaLabel}` : 'Decrease value'}
        title="Decrease (Shift+click for 10x)"
      >
        <Minus size={iconSize} aria-hidden="true" />
      </button>
      <input
        type="number"
        className="number-spinner__input no-spinners"
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={ariaLabel}
        value={draft !== null ? draft : value}
        onChange={handleInputChange}
        onBlur={handleBlur}
        style={{
          width: `${charLength + 0.5}ch`,
          backgroundColor: 'color-mix(in srgb, var(--primary) 15%, transparent)',
          color: 'var(--text-main)',
          borderRadius: '2px',
        }}
      />
      <button
        type="button"
        className="number-spinner__button"
        onClick={handleStep(1)}
        disabled={disabled || value >= max}
        aria-label={ariaLabel ? `Increase ${ariaLabel}` : 'Increase value'}
        title="Increase (Shift+click for 10x)"
      >
        <Plus size={iconSize} aria-hidden="true" />
      </button>
    </div>
  );
}
