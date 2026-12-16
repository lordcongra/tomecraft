import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AbilityScoreEditor } from '@/features/build/AbilityScoreEditor';
import { type GrantSource } from '@/features/build/grantResolverUtils';
import { type Level1HpBreakdown } from '@/features/build/guidedWizardUtils';
import { WizardGrantButtons, type AbilityMethod } from '@/features/build/GuidedWizardSteps';
import { Badge, StatChip } from '@/components/ui';
import type { AbilityKey, Character } from '@/types';
import { ABILITY_KEYS, type ResolvedCharacterStats } from '@/utils/statResolver';

export function WizardAbilityStep(props: {
  character: Character;
  stats: ResolvedCharacterStats;
  primaryAbilities?: readonly AbilityKey[];
  abilityMethod: AbilityMethod;
  onMethodChange: (method: AbilityMethod) => void;
  onUpdateCharacter: (next: Character) => void;
}) {
  return (
    <AbilityScoreEditor
      character={props.character}
      stats={props.stats}
      primaryAbilities={props.primaryAbilities}
      method={props.abilityMethod}
      onMethodChange={props.onMethodChange}
      onUpdateCharacter={props.onUpdateCharacter}
      idPrefix="Wizard"
    />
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
  const totalBgAsi = ABILITY_KEYS.reduce((sum, k) => sum + (props.character.abilityBonuses[k] ?? 0), 0);
  const hasName = props.character.name.trim().length > 0;
  const hasSpecies = props.character.species.trim().length > 0;
  const hasBgAndAsi = props.character.background.trim().length > 0 && totalBgAsi === 3;
  const hasClass = props.character.classes.length > 0;
  const hasAbilities = ABILITY_KEYS.every(
    (k) => props.character.baseAbilities[k] >= 3 && props.character.baseAbilities[k] <= 20,
  );
  const noPendingChoices = props.pendingGrants.length === 0;

  const readinessItems = [
    { label: 'Name', ready: hasName },
    { label: 'Species', ready: hasSpecies },
    { label: 'Background + ASI', ready: hasBgAndAsi },
    { label: 'Class', ready: hasClass },
    { label: 'Ability Scores', ready: hasAbilities },
    {
      label: noPendingChoices ? 'No Pending Choices' : `${props.pendingGrants.length} Pending Choices`,
      ready: noPendingChoices,
    },
  ];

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

      <div className="tc-build__choice-block">
        <span className="tc-build__label">Character Readiness</span>
        <div className="tc-build__pills">
          {readinessItems.map((item) => (
            <Badge key={item.label} tone={item.ready ? 'success' : 'warning'}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                {item.ready ? (
                  <CheckCircle2 size={12} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={12} aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </span>
            </Badge>
          ))}
        </div>
      </div>

      <WizardGrantButtons grants={props.pendingGrants} pendingKeySet={props.pendingKeySet} onConfigureGrant={props.onConfigureGrant} />
    </div>
  );
}
