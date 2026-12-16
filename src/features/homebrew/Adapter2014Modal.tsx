import { useMemo, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import type { AbilityKey, HomebrewPack } from '@/types';
import { adaptPack2014To2024, type BackgroundAsiChoice } from '@/utils/adapter2014';
import { ABILITY_KEYS } from '@/utils/statResolver';
import '@/features/homebrew/homebrew.css';

export interface Adapter2014ModalProps {
  open: boolean;
  pack: HomebrewPack | null;
  onClose: () => void;
  onApplyAdapted: (pack: HomebrewPack) => void;
}

export function Adapter2014Modal({ open, pack, onClose, onApplyAdapted }: Adapter2014ModalProps) {
  const [routeMode, setRouteMode] = useState<'none' | '2-1' | '1-1-1'>('2-1');
  const [plusTwo, setPlusTwo] = useState<AbilityKey>('str');
  const [plusOne, setPlusOne] = useState<AbilityKey>('con');
  const [triple, setTriple] = useState<[AbilityKey, AbilityKey, AbilityKey]>(['str', 'dex', 'con']);
  const [adaptationNotes, setAdaptationNotes] = useState(
    'Converted 2014 racial ASIs to 2024 Background ASI routing.',
  );

  const preview = useMemo(() => {
    if (!pack) return null;
    try {
      let asiChoice: BackgroundAsiChoice | undefined;
      if (routeMode === '2-1') {
        asiChoice = { mode: '2-1', plusTwo, plusOne };
      } else if (routeMode === '1-1-1') {
        asiChoice = { mode: '1-1-1', abilities: triple };
      }
      return { ok: true as const, result: adaptPack2014To2024(pack, { asiChoice }) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Invalid Background ASI configuration.',
      };
    }
  }, [pack, routeMode, plusTwo, plusOne, triple]);

  if (!pack) return null;

  return (
    <Modal
      open={open}
      title={`2014 → 2024 Adapter: ${pack.name}`}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!preview?.ok}
            onClick={() => {
              if (!preview?.ok) return;
              onApplyAdapted(preview.result.pack);
              onClose();
            }}
          >
            <ArrowRightLeft size={14} aria-hidden="true" />
            <span>Apply 2024 Adaptation</span>
          </Button>
        </>
      }
    >
      <div className="tc-homebrew__stack">
        <p className="tc-homebrew__muted">
          Strips fixed 2014 racial ASI modifiers and optionally routes them to a 2024 Background (+2/+1 or
          +1/+1/+1) entry.
        </p>

        <div className="tc-homebrew__actions">
          <span className="tc-homebrew__label">Background ASI Routing</span>
          <Button size="sm" variant={routeMode === '2-1' ? 'primary' : 'ghost'} onClick={() => setRouteMode('2-1')}>
            +2 / +1
          </Button>
          <Button
            size="sm"
            variant={routeMode === '1-1-1' ? 'primary' : 'ghost'}
            onClick={() => setRouteMode('1-1-1')}
          >
            +1 / +1 / +1
          </Button>
          <Button size="sm" variant={routeMode === 'none' ? 'primary' : 'ghost'} onClick={() => setRouteMode('none')}>
            Strip Only
          </Button>
        </div>

        {routeMode === '2-1' && (
          <div className="tc-homebrew__actions">
            <select
              aria-label="Adapter +2 ability"
              className="tc-homebrew__select"
              style={{ width: 'auto' }}
              value={plusTwo}
              onChange={(e) => setPlusTwo(e.target.value as AbilityKey)}
            >
              {ABILITY_KEYS.map((k) => (
                <option key={k} value={k}>
                  +2 {k.toUpperCase()}
                </option>
              ))}
            </select>
            <select
              aria-label="Adapter +1 ability"
              className="tc-homebrew__select"
              style={{ width: 'auto' }}
              value={plusOne}
              onChange={(e) => setPlusOne(e.target.value as AbilityKey)}
            >
              {ABILITY_KEYS.map((k) => (
                <option key={k} value={k}>
                  +1 {k.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        )}

        {routeMode === '1-1-1' && (
          <div className="tc-homebrew__actions">
            {([0, 1, 2] as const).map((idx) => (
              <select
                key={idx}
                aria-label={`Adapter +1 ability ${idx + 1}`}
                className="tc-homebrew__select"
                style={{ width: 'auto' }}
                value={triple[idx]}
                onChange={(e) => {
                  const next = [...triple] as [AbilityKey, AbilityKey, AbilityKey];
                  next[idx] = e.target.value as AbilityKey;
                  setTriple(next);
                }}
              >
                {ABILITY_KEYS.map((k) => (
                  <option key={k} value={k}>
                    +1 {k.toUpperCase()}
                  </option>
                ))}
              </select>
            ))}
          </div>
        )}

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">adaptationNotes</span>
          <textarea
            aria-label="Adaptation notes"
            className="tc-homebrew__textarea"
            value={adaptationNotes}
            onChange={(e) => setAdaptationNotes(e.target.value)}
          />
        </label>

        {preview && !preview.ok && <p className="tc-homebrew__error">{preview.error}</p>}

        {preview?.ok && (
          <div className="tc-homebrew__preview">
            <div className="tc-homebrew__actions">
              <Badge tone="primary">Stripped Feats: {preview.result.report.convertedCount}</Badge>
              <Badge tone="success">Ruleset: {preview.result.pack.ruleset}</Badge>
            </div>
            {preview.result.report.appliedRules.map((rule, i) => (
              <p key={i} className="tc-homebrew__muted">
                • {rule}
              </p>
            ))}
            {preview.result.report.warnings.map((warn, i) => (
              <p key={i} className="tc-homebrew__error">
                Warning: {warn}
              </p>
            ))}
            {adaptationNotes.trim() && (
              <p className="tc-homebrew__muted">Note: {adaptationNotes.trim()}</p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
