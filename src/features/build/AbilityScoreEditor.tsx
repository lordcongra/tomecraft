import { useMemo, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import { Badge, Button, NumberSpinner } from '@/components/ui';
import {
  DEFAULT_ROLLED_ASSIGNMENTS,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  STANDARD_ARRAY,
  applyRolledAssignments,
  assignRolledSlot,
  assignStandardArrayValue,
  createPointBuyBaseline,
  createStandardArrayAbilities,
  getPointBuySpent,
  rollAbilityScoreSet,
  type AbilityMethod,
} from '@/features/build/guidedWizardUtils';
import type { AbilityKey, Character } from '@/types';
import { ABILITY_KEYS, type ResolvedCharacterStats } from '@/utils/statResolver';

export interface AbilityScoreEditorProps {
  character: Character;
  stats: ResolvedCharacterStats;
  primaryAbilities?: readonly AbilityKey[];
  method: AbilityMethod;
  onMethodChange: (method: AbilityMethod) => void;
  onUpdateCharacter: (next: Character) => void;
  idPrefix?: string;
}

export function AbilityScoreEditor({
  character,
  stats,
  primaryAbilities = [],
  method,
  onMethodChange,
  onUpdateCharacter,
  idPrefix = 'Ability',
}: AbilityScoreEditorProps) {
  const [rolledPool, setRolledPool] = useState<number[]>([]);
  const [rolledAssignments, setRolledAssignments] = useState<Record<AbilityKey, number>>(
    DEFAULT_ROLLED_ASSIGNMENTS,
  );

  const pointBuySpent = useMemo(
    () => getPointBuySpent(character.baseAbilities),
    [character.baseAbilities],
  );
  const remaining = POINT_BUY_BUDGET - pointBuySpent;
  const primarySet = useMemo(() => new Set(primaryAbilities), [primaryAbilities]);

  const triggerRollSet = () => {
    const nextPool = rollAbilityScoreSet();
    setRolledPool(nextPool);
    setRolledAssignments(DEFAULT_ROLLED_ASSIGNMENTS);
    onUpdateCharacter({
      ...character,
      baseAbilities: applyRolledAssignments(nextPool, DEFAULT_ROLLED_ASSIGNMENTS),
    });
  };

  const handleSelectMethod = (nextMethod: AbilityMethod) => {
    onMethodChange(nextMethod);
    if (nextMethod === 'standard') {
      onUpdateCharacter({ ...character, baseAbilities: createStandardArrayAbilities() });
    } else if (nextMethod === 'point-buy') {
      onUpdateCharacter({ ...character, baseAbilities: createPointBuyBaseline() });
    } else if (nextMethod === 'roll') {
      if (rolledPool.length === 6) {
        onUpdateCharacter({
          ...character,
          baseAbilities: applyRolledAssignments(rolledPool, rolledAssignments),
        });
      } else {
        triggerRollSet();
      }
    }
  };

  const handleResetRolled = () => {
    if (rolledPool.length !== 6) return;
    setRolledAssignments(DEFAULT_ROLLED_ASSIGNMENTS);
    onUpdateCharacter({
      ...character,
      baseAbilities: applyRolledAssignments(rolledPool, DEFAULT_ROLLED_ASSIGNMENTS),
    });
  };

  return (
    <div className="tc-build__list">
      <div className="tc-build__row">
        <div className="tc-build__actions">
          <Button
            size="sm"
            variant={method === 'standard' ? 'primary' : 'ghost'}
            onClick={() => handleSelectMethod('standard')}
          >
            Standard Array
          </Button>
          <Button
            size="sm"
            variant={method === 'point-buy' ? 'primary' : 'ghost'}
            onClick={() => handleSelectMethod('point-buy')}
          >
            27-Point Buy
          </Button>
          <Button
            size="sm"
            variant={method === 'roll' ? 'primary' : 'ghost'}
            onClick={() => handleSelectMethod('roll')}
          >
            <Dices size={14} aria-hidden="true" />
            <span>Roll (4d6)</span>
          </Button>
          <Button
            size="sm"
            variant={method === 'manual' ? 'primary' : 'ghost'}
            onClick={() => handleSelectMethod('manual')}
          >
            Manual
          </Button>
        </div>

        {method === 'standard' && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              onUpdateCharacter({ ...character, baseAbilities: createStandardArrayAbilities() })
            }
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Array</span>
          </Button>
        )}

        {method === 'point-buy' && (
          <Badge tone={remaining < 0 ? 'danger' : remaining === 0 ? 'success' : 'primary'}>
            Points Left: {remaining} / {POINT_BUY_BUDGET}
          </Badge>
        )}

        {method === 'roll' && (
          <div className="tc-build__actions">
            <Button size="sm" variant="secondary" onClick={triggerRollSet}>
              <Dices size={14} aria-hidden="true" />
              <span>Re-roll 4d6</span>
            </Button>
            {rolledPool.length === 6 && (
              <Button size="sm" variant="ghost" onClick={handleResetRolled}>
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {method === 'point-buy' && (
        <p className="tc-build__hint">
          Costs: 8=0, 9=1, 10=2, 11=3, 12=4, 13=5, 14=7, 15=9 (range 8–15 before Background ASI).
        </p>
      )}

      {method === 'roll' && rolledPool.length === 6 && (
        <p className="tc-build__hint">
          Rolled (4d6 drop lowest): {rolledPool.join(', ')} — assign each roll to an ability.
        </p>
      )}

      <div className="tc-build__abilities">
        {ABILITY_KEYS.map((key) => {
          const baseVal = character.baseAbilities[key];
          const bgBonus = character.abilityBonuses[key];
          const resolved = stats.abilities[key];
          const isPrimary = primarySet.has(key);

          return (
            <div key={key} className="tc-build__ability-card">
              <div className="tc-build__row-info">
                <span className="tc-build__label">{key.toUpperCase()}</span>
                {isPrimary && <Badge tone="primary">Primary</Badge>}
              </div>

              {method === 'standard' ? (
                <select
                  aria-label={`${idPrefix} Standard array ${key.toUpperCase()}`}
                  className="tc-build__select tc-build__select--compact"
                  style={{ minWidth: 68 }}
                  value={baseVal}
                  onChange={(e) =>
                    onUpdateCharacter({
                      ...character,
                      baseAbilities: assignStandardArrayValue(
                        character.baseAbilities,
                        key,
                        Number(e.target.value),
                      ),
                    })
                  }
                >
                  {STANDARD_ARRAY.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                  {!STANDARD_ARRAY.includes(baseVal) && <option value={baseVal}>{baseVal}</option>}
                </select>
              ) : method === 'roll' && rolledPool.length === 6 ? (
                <select
                  aria-label={`${idPrefix} Rolled ${key.toUpperCase()}`}
                  className="tc-build__select tc-build__select--compact"
                  style={{ minWidth: 68 }}
                  value={rolledAssignments[key]}
                  onChange={(e) => {
                    const nextAssignments = assignRolledSlot(
                      rolledAssignments,
                      key,
                      Number(e.target.value),
                    );
                    setRolledAssignments(nextAssignments);
                    onUpdateCharacter({
                      ...character,
                      baseAbilities: applyRolledAssignments(rolledPool, nextAssignments),
                    });
                  }}
                >
                  {rolledPool.map((val, idx) => (
                    <option key={idx} value={idx}>
                      {val}
                    </option>
                  ))}
                </select>
              ) : (
                <NumberSpinner
                  ariaLabel={`${idPrefix} Base ${key.toUpperCase()}`}
                  min={method === 'point-buy' ? 8 : 1}
                  max={method === 'point-buy' ? 15 : 30}
                  value={baseVal}
                  onChange={(val) => {
                    if (method === 'point-buy') {
                      const delta = (POINT_BUY_COSTS[val] ?? 0) - (POINT_BUY_COSTS[baseVal] ?? 0);
                      if (delta > 0 && pointBuySpent + delta > POINT_BUY_BUDGET) return;
                    }
                    onUpdateCharacter({
                      ...character,
                      baseAbilities: { ...character.baseAbilities, [key]: val },
                    });
                  }}
                />
              )}

              <span className="tc-build__ability-total">
                {resolved.score} ({resolved.modifier >= 0 ? `+${resolved.modifier}` : resolved.modifier})
              </span>
              {bgBonus > 0 && <Badge tone="primary">BG +{bgBonus}</Badge>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
