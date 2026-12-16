import { useState, type FormEvent } from 'react';
import { Dices, RotateCcw, Trash2, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { useDiceStore, type DiceRollEntry } from '@/store/useDiceStore';
import type { RollMode } from '@/utils/dice';
import '@/features/dice/dice.css';

const QUICK_PRESETS = ['1d20', '1d12', '1d10', '1d8', '1d6', '1d4'] as const;

const MODE_LABELS: ReadonlyArray<{ value: RollMode; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'advantage', label: 'Advantage' },
  { value: 'disadvantage', label: 'Disadv.' },
];

function formatRollDetail(entry: DiceRollEntry): string {
  const { result } = entry;
  const diceBreakdown = result.terms
    .map((term) => {
      const rolls = term.rolls
        .map((r) => (r.kept ? String(r.value) : `~${r.value}~`))
        .join(', ');
      return `${term.formula} [${rolls}]`;
    })
    .join(' + ');
  const bonus =
    result.flatBonus !== 0
      ? ` ${result.flatBonus > 0 ? '+' : '-'} ${Math.abs(result.flatBonus)}`
      : '';
  return `${diceBreakdown}${bonus}`;
}

export function DiceTray() {
  const history = useDiceStore((s) => s.history);
  const isTrayOpen = useDiceStore((s) => s.isTrayOpen);
  const rollMode = useDiceStore((s) => s.rollMode);
  const roll = useDiceStore((s) => s.roll);
  const clearHistory = useDiceStore((s) => s.clearHistory);
  const setTrayOpen = useDiceStore((s) => s.setTrayOpen);
  const setRollMode = useDiceStore((s) => s.setRollMode);

  const [formula, setFormula] = useState('1d20');
  const [error, setError] = useState<string | null>(null);

  const handleRollSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setError(null);
      roll(formula, `Custom (${formula.trim()})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid dice formula.');
    }
  };

  const handlePresetRoll = (preset: string) => {
    setError(null);
    setFormula(preset);
    roll(preset, `Quick ${preset}`);
  };

  const handleReroll = (entry: DiceRollEntry) => {
    setError(null);
    roll(entry.result.formula, entry.label, entry.result.mode);
  };

  if (!isTrayOpen) {
    const latest = history[0];
    return (
      <Button
        variant="primary"
        className="tc-dice-fab"
        onClick={() => setTrayOpen(true)}
        aria-label="Open dice tray"
      >
        <Dices size={18} aria-hidden="true" />
        <span>Dice</span>
        {latest && (
          <Badge tone="primary">{latest.result.total}</Badge>
        )}
      </Button>
    );
  }

  return (
    <aside className="tc-dice-tray" aria-label="Dice Tray">
      <header className="tc-dice-tray__header">
        <div className="tc-dice-tray__title">
          <Dices size={18} aria-hidden="true" />
          <span>Dice Tray</span>
        </div>
        <div className="tc-dice-tray__actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={clearHistory}
            disabled={history.length === 0}
            aria-label="Clear roll history"
            title="Clear roll history"
          >
            <Trash2 size={14} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTrayOpen(false)}
            aria-label="Close dice tray"
            title="Close dice tray"
          >
            <X size={16} aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="tc-dice-tray__modes" role="group" aria-label="Roll mode">
        {MODE_LABELS.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant={rollMode === option.value ? 'primary' : 'default'}
            onClick={() => setRollMode(option.value)}
            aria-pressed={rollMode === option.value}
          >
            {option.label}
          </Button>
        ))}
      </div>

      <form className="tc-dice-tray__form" onSubmit={handleRollSubmit}>
        <input
          type="text"
          className="tc-dice-tray__input"
          value={formula}
          onChange={(e) => setFormula(e.target.value)}
          placeholder="e.g. 1d20+5, 2d6+3"
          aria-label="Dice formula"
        />
        <Button type="submit" variant="primary" size="sm">
          Roll
        </Button>
      </form>

      {error && (
        <p className="tc-dice-tray__error" role="alert">
          {error}
        </p>
      )}

      <div className="tc-dice-tray__presets">
        {QUICK_PRESETS.map((preset) => (
          <Button key={preset} size="sm" onClick={() => handlePresetRoll(preset)}>
            {preset}
          </Button>
        ))}
      </div>

      <div className="tc-dice-tray__history" aria-label="Roll history">
        {history.length === 0 ? (
          <div className="tc-dice-tray__empty">No rolls yet. Click any stat, weapon, or preset.</div>
        ) : (
          history.map((entry) => {
            const totalClass = [
              'tc-dice-entry__total',
              entry.result.isCritical ? 'tc-dice-entry__total--crit' : '',
              entry.result.isFumble ? 'tc-dice-entry__total--fumble' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={entry.id}
                type="button"
                className="tc-dice-entry"
                onClick={() => handleReroll(entry)}
                title="Click to reroll"
              >
                <div className="tc-dice-entry__meta">
                  <span className="tc-dice-entry__label">
                    {entry.label}
                    {entry.result.mode !== 'normal' && ` (${entry.result.mode})`}
                  </span>
                  <span className="tc-dice-entry__detail">
                    <RotateCcw size={11} aria-hidden="true" style={{ marginRight: 4 }} />
                    {formatRollDetail(entry)}
                  </span>
                </div>
                <span className={totalClass}>{entry.result.total}</span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
