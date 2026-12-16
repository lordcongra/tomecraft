import { useState } from 'react';
import { Badge, Button, Card } from '@/components/ui';
import { AbilityScoreEditor } from '@/features/build/AbilityScoreEditor';
import { hasUnappliedBackgroundAsi, type AbilityMethod } from '@/features/build/guidedWizardUtils';
import type { AbilityKey, Character } from '@/types';
import { ABILITY_KEYS, type ResolvedCharacterStats } from '@/utils/statResolver';

export interface BuildAbilitiesCardProps {
  character: Character;
  stats: ResolvedCharacterStats;
  primaryAbilities?: readonly AbilityKey[];
  asiMode: '2-1' | '1-1-1';
  plusTwo: AbilityKey;
  plusOne: AbilityKey;
  tripleAsi: [AbilityKey, AbilityKey, AbilityKey];
  asiError: string | null;
  onUpdateCharacter: (next: Character) => void;
  onAsiModeChange: (mode: '2-1' | '1-1-1') => void;
  onPlusTwoChange: (key: AbilityKey) => void;
  onPlusOneChange: (key: AbilityKey) => void;
  onTripleAsiChange: (next: [AbilityKey, AbilityKey, AbilityKey]) => void;
  onApplyBackgroundAsi: () => void;
}

export function BuildAbilitiesCard({
  character,
  stats,
  primaryAbilities = [],
  asiMode,
  plusTwo,
  plusOne,
  tripleAsi,
  asiError,
  onUpdateCharacter,
  onAsiModeChange,
  onPlusTwoChange,
  onPlusOneChange,
  onTripleAsiChange,
  onApplyBackgroundAsi,
}: BuildAbilitiesCardProps) {
  const [abilityMethod, setAbilityMethod] = useState<AbilityMethod>('manual');
  const unappliedAsi = hasUnappliedBackgroundAsi(
    character.abilityBonuses,
    asiMode,
    plusTwo,
    plusOne,
    tripleAsi,
  );

  return (
    <Card title="Base Abilities & 2024 Background ASIs">
      <AbilityScoreEditor
        character={character}
        stats={stats}
        primaryAbilities={primaryAbilities}
        method={abilityMethod}
        onMethodChange={setAbilityMethod}
        onUpdateCharacter={onUpdateCharacter}
        idPrefix="Freeform"
      />

      <div className="tc-build__row" style={{ marginTop: 12 }}>
        <div className="tc-build__actions">
          <Button size="sm" variant={asiMode === '2-1' ? 'primary' : 'ghost'} onClick={() => onAsiModeChange('2-1')}>
            +2 / +1
          </Button>
          <Button size="sm" variant={asiMode === '1-1-1' ? 'primary' : 'ghost'} onClick={() => onAsiModeChange('1-1-1')}>
            +1 / +1 / +1
          </Button>
          {asiMode === '2-1' ? (
            <>
              <select
                aria-label="Background +2 ability"
                className="tc-build__select"
                style={{ width: 'auto' }}
                value={plusTwo}
                onChange={(e) => onPlusTwoChange(e.target.value as AbilityKey)}
              >
                {ABILITY_KEYS.map((k) => (
                  <option key={k} value={k}>+2 {k.toUpperCase()}</option>
                ))}
              </select>
              <select
                aria-label="Background +1 ability"
                className="tc-build__select"
                style={{ width: 'auto' }}
                value={plusOne}
                onChange={(e) => onPlusOneChange(e.target.value as AbilityKey)}
              >
                {ABILITY_KEYS.map((k) => (
                  <option key={k} value={k}>+1 {k.toUpperCase()}</option>
                ))}
              </select>
            </>
          ) : (
            ([0, 1, 2] as const).map((idx) => (
              <select
                key={idx}
                aria-label={`Background +1 ability ${idx + 1}`}
                className="tc-build__select"
                style={{ width: 'auto' }}
                value={tripleAsi[idx]}
                onChange={(e) => {
                  const next = [...tripleAsi] as [AbilityKey, AbilityKey, AbilityKey];
                  next[idx] = e.target.value as AbilityKey;
                  onTripleAsiChange(next);
                }}
              >
                {ABILITY_KEYS.map((k) => (
                  <option key={k} value={k}>+1 {k.toUpperCase()}</option>
                ))}
              </select>
            ))
          )}
        </div>
        <div className="tc-build__actions">
          {unappliedAsi && <Badge tone="warning">Unapplied changes</Badge>}
          <Button size="sm" variant="secondary" onClick={onApplyBackgroundAsi}>Apply Background ASI</Button>
        </div>
      </div>
      {asiError && <p className="tc-build__error">{asiError}</p>}
    </Card>
  );
}
