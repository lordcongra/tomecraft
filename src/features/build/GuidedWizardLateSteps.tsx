import { RotateCcw } from 'lucide-react';
import { Badge, Button, NumberSpinner, StatChip } from '@/components/ui';
import { type GrantSource } from '@/features/build/grantResolverUtils';
import {
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  STANDARD_ARRAY,
  assignStandardArrayValue,
  createStandardArrayAbilities,
  type Level1HpBreakdown,
} from '@/features/build/guidedWizardUtils';
import { WizardGrantButtons, type AbilityMethod } from '@/features/build/GuidedWizardSteps';
import type { Character } from '@/types';
import { ABILITY_KEYS, type ResolvedCharacterStats } from '@/utils/statResolver';

export function WizardAbilityStep(props: {
  character: Character;
  stats: ResolvedCharacterStats;
  abilityMethod: AbilityMethod;
  pointBuySpent: number;
  onMethodChange: (method: AbilityMethod) => void;
  onUpdateCharacter: (next: Character) => void;
}) {
  const remaining = POINT_BUY_BUDGET - props.pointBuySpent;
  return (
    <div className="tc-build__list">
      <div className="tc-build__row">
        <div className="tc-build__actions">
          <Button size="sm" variant={props.abilityMethod === 'standard' ? 'primary' : 'ghost'} onClick={() => props.onMethodChange('standard')}>Standard Array</Button>
          <Button size="sm" variant={props.abilityMethod === 'point-buy' ? 'primary' : 'ghost'} onClick={() => props.onMethodChange('point-buy')}>27-Point Buy</Button>
          <Button size="sm" variant={props.abilityMethod === 'manual' ? 'primary' : 'ghost'} onClick={() => props.onMethodChange('manual')}>Manual</Button>
        </div>
        {props.abilityMethod === 'standard' && (
          <Button size="sm" variant="ghost" onClick={() => props.onUpdateCharacter({ ...props.character, baseAbilities: createStandardArrayAbilities() })}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Array</span>
          </Button>
        )}
        {props.abilityMethod === 'point-buy' && (
          <Badge tone={remaining < 0 ? 'danger' : remaining === 0 ? 'success' : 'primary'}>
            Points Left: {remaining} / {POINT_BUY_BUDGET}
          </Badge>
        )}
      </div>

      <div className="tc-build__abilities">
        {ABILITY_KEYS.map((key) => {
          const baseVal = props.character.baseAbilities[key];
          const bgBonus = props.character.abilityBonuses[key];
          const resolved = props.stats.abilities[key];
          return (
            <div key={key} className="tc-build__ability-card">
              <span className="tc-build__label">{key.toUpperCase()}</span>
              {props.abilityMethod === 'standard' ? (
                <select
                  aria-label={`Standard array ${key.toUpperCase()}`}
                  className="tc-build__select tc-build__select--compact"
                  style={{ minWidth: 68 }}
                  value={baseVal}
                  onChange={(e) =>
                    props.onUpdateCharacter({
                      ...props.character,
                      baseAbilities: assignStandardArrayValue(props.character.baseAbilities, key, Number(e.target.value)),
                    })
                  }
                >
                  {STANDARD_ARRAY.map((v) => <option key={v} value={v}>{v}</option>)}
                  {!STANDARD_ARRAY.includes(baseVal) && <option value={baseVal}>{baseVal}</option>}
                </select>
              ) : (
                <NumberSpinner
                  ariaLabel={`Wizard Base ${key.toUpperCase()}`}
                  min={props.abilityMethod === 'point-buy' ? 8 : 1}
                  max={props.abilityMethod === 'point-buy' ? 15 : 30}
                  value={baseVal}
                  onChange={(val) => {
                    if (props.abilityMethod === 'point-buy') {
                      const delta = (POINT_BUY_COSTS[val] ?? 0) - (POINT_BUY_COSTS[baseVal] ?? 0);
                      if (delta > 0 && props.pointBuySpent + delta > POINT_BUY_BUDGET) return;
                    }
                    props.onUpdateCharacter({
                      ...props.character,
                      baseAbilities: { ...props.character.baseAbilities, [key]: val },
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

export function WizardSummaryStep(props: {
  character: Character;
  stats: ResolvedCharacterStats;
  hpBreakdown: Level1HpBreakdown;
  pendingGrants: readonly GrantSource[];
  pendingKeySet: ReadonlySet<string>;
  onConfigureGrant: (sourceKey: string) => void;
}) {
  const primary = props.character.classes[0];
  return (
    <div className="tc-build__list">
      <div className="tc-build__choice-block">
        <div className="tc-build__detail-meta">
          <strong>{props.character.name || 'Unnamed Adventurer'}</strong>
          <Badge tone="neutral">{props.character.species || 'No Species'}</Badge>
          <Badge tone="neutral">{props.character.background || 'No Background'}</Badge>
          <Badge tone="primary">{primary ? `${primary.className} Lv 1` : 'No Class'}</Badge>
        </div>
        <p className="tc-build__detail-text">
          Level 1 Max HP: <strong>{props.hpBreakdown.total}</strong> (d{props.hpBreakdown.hitDie} max {props.hpBreakdown.hitDie}
          {props.hpBreakdown.conMod >= 0 ? ` + ${props.hpBreakdown.conMod} CON` : ` - ${Math.abs(props.hpBreakdown.conMod)} CON`}
          {props.hpBreakdown.toughBonus > 0 ? ` + ${props.hpBreakdown.toughBonus} Tough` : ''})
        </p>
      </div>

      <div className="tc-build__pills">
        {ABILITY_KEYS.map((key) => (
          <StatChip
            key={key}
            label={key.toUpperCase()}
            value={props.stats.abilities[key].score}
            sublabel={props.stats.abilities[key].modifier >= 0 ? `+${props.stats.abilities[key].modifier}` : `${props.stats.abilities[key].modifier}`}
          />
        ))}
      </div>

      <WizardGrantButtons grants={props.pendingGrants} pendingKeySet={props.pendingKeySet} onConfigureGrant={props.onConfigureGrant} />
    </div>
  );
}
