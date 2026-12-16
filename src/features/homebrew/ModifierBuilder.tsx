import { useEffect, useMemo, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { Badge, Button, Card, NumberSpinner, StatChip } from '@/components/ui';
import {
  DAMAGE_TYPES,
  SKILL_KEYS,
  TARGET_OPTION_GROUPS,
  computePreviewDeltas,
  formatSkillName,
} from '@/features/homebrew/modifierBuilderUtils';
import { useCharacterStore } from '@/store/useCharacterStore';
import type { Modifier, StackingRule } from '@/types';
import { parseModifierRules } from '@/utils/modifierParser';
import { ABILITY_KEYS } from '@/utils/statResolver';
import '@/features/homebrew/homebrew.css';

export interface ModifierBuilderProps {
  onAddToPack?: (name: string, description: string, modifiers: Modifier[]) => void;
  onModifiersChange?: (modifiers: Modifier[]) => void;
  importedShorthand?: { text: string; name?: string; nonce: number } | null;
  shorthand?: string;
  onShorthandChange?: (text: string) => void;
  ruleNameOverride?: string;
  embedded?: boolean;
  title?: string;
}

const QUICK_TAGS: ReadonlyArray<string> = [
  '+1 ac while armored',
  '+2 damageBonus while raging',
  'advantage initiative',
  'resistance fire',
  'proficiency perception',
  'expertise stealth',
  '+1 all saves',
  '+10 speed.walk',
];

export function ModifierBuilder({
  onAddToPack,
  onModifiersChange,
  importedShorthand,
  shorthand: controlledShorthand,
  onShorthandChange,
  ruleNameOverride,
  embedded = false,
  title = 'Modifier Builder & Live Smart Preview',
}: ModifierBuilderProps) {
  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);

  const activeCharacter = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );

  const [ruleName, setRuleName] = useState('');
  const [internalShorthand, setInternalShorthand] = useState('');
  const shorthand = controlledShorthand !== undefined ? controlledShorthand : internalShorthand;
  const setShorthand = (updater: string | ((prev: string) => string)) => {
    const next = typeof updater === 'function' ? updater(shorthand) : updater;
    if (controlledShorthand === undefined) {
      setInternalShorthand(next);
    }
    onShorthandChange?.(next);
  };
  const effectiveRuleName = ruleNameOverride !== undefined ? ruleNameOverride : ruleName;
  const [tagTarget, setTagTarget] = useState<string>('ac');
  const [tagStacking, setTagStacking] = useState<StackingRule>('stack');
  const [tagValue, setTagValue] = useState(1);
  const [tagDamageType, setTagDamageType] = useState('fire');
  const [tagGrantTarget, setTagGrantTarget] = useState('perception');
  const [tagCondition, setTagCondition] = useState('');

  const parsed = useMemo(
    () =>
      parseModifierRules(shorthand, {
        sourceId: `hb-${effectiveRuleName.toLowerCase().replace(/\s+/g, '-') || 'custom'}`,
        sourceLabel: effectiveRuleName.trim() || 'Homebrew Rule',
      }),
    [shorthand, effectiveRuleName],
  );

  useEffect(() => {
    if (!importedShorthand) return;
    if (importedShorthand.name !== undefined) {
      setRuleName(importedShorthand.name);
    }
    setShorthand(importedShorthand.text);
  }, [importedShorthand]);

  useEffect(() => {
    onModifiersChange?.(parsed.modifiers);
  }, [onModifiersChange, parsed.modifiers]);

  const previewDeltas = useMemo(
    () => (activeCharacter ? computePreviewDeltas(activeCharacter, parsed) : []),
    [activeCharacter, parsed],
  );

  const isDefenseTarget = tagTarget.startsWith('defense.');
  const isGrantTarget = tagTarget.startsWith('grant.');

  const appendTagClause = () => {
    const condSuffix = tagCondition.trim() ? ` while ${tagCondition.trim()}` : '';
    let clause = '';
    if (isDefenseTarget) {
      const kind = tagTarget.slice('defense.'.length);
      clause = `${kind} ${tagDamageType.trim().toLowerCase() || 'fire'}${condSuffix}`;
    } else if (isGrantTarget) {
      const kind = tagTarget.slice('grant.'.length);
      const grantTarget =
        kind === 'expertise' && tagGrantTarget.startsWith('save.') ? 'perception' : tagGrantTarget;
      clause = `${kind} ${grantTarget}${condSuffix}`;
    } else {
      const targetExpr = tagTarget === 'all-saves' ? 'all saves' : tagTarget;
      if (tagStacking === 'advantage' || tagStacking === 'disadvantage') {
        clause = `${tagStacking} ${targetExpr}${condSuffix}`;
      } else if (tagStacking === 'override') {
        clause = `override ${targetExpr} ${tagValue}${condSuffix}`;
      } else {
        const val = tagValue;
        const prefix = tagStacking === 'highest' ? 'highest ' : '';
        clause = `${prefix}${val >= 0 ? `+${val}` : val} ${targetExpr}${condSuffix}`;
      }
    }
    setShorthand((prev) => (prev.trim() ? `${prev.trim()}\n${clause}` : clause));
  };

  const handleApplyToCharacter = () => {
    if (!activeCharacter || parsed.modifiers.length === 0) return;
    const stamp = Date.now().toString(36);
    const stamped = parsed.modifiers.map((m, idx) => ({ ...m, id: `${m.id}-${stamp}-${idx}` }));
    upsertCharacter({
      ...activeCharacter,
      customModifiers: [...activeCharacter.customModifiers, ...stamped],
    });
  };

  const content = (
      <div className="tc-homebrew__stack">
        {ruleNameOverride === undefined && (
          <label className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Rule / Feat Name</span>
            <input
              aria-label="Modifier rule name"
              placeholder="e.g. Arcane Ward"
              className="tc-homebrew__input"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
            />
          </label>
        )}

        <div className="tc-homebrew__actions">
          <select
            aria-label="Modifier target"
            className="tc-homebrew__select"
            style={{ width: 'auto', flex: 1 }}
            value={tagTarget}
            onChange={(e) => setTagTarget(e.target.value)}
          >
            {TARGET_OPTION_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {isDefenseTarget ? (
            <select
              aria-label="Damage type"
              className="tc-homebrew__select"
              style={{ width: 'auto' }}
              value={tagDamageType}
              onChange={(e) => setTagDamageType(e.target.value)}
            >
              {DAMAGE_TYPES.map((dmg) => (
                <option key={dmg} value={dmg}>
                  {dmg}
                </option>
              ))}
            </select>
          ) : isGrantTarget ? (
            <select
              aria-label="Proficiency target"
              className="tc-homebrew__select"
              style={{ width: 'auto' }}
              value={
                tagTarget === 'grant.expertise' && tagGrantTarget.startsWith('save.')
                  ? 'perception'
                  : tagGrantTarget
              }
              onChange={(e) => setTagGrantTarget(e.target.value)}
            >
              <optgroup label="Skills">
                {SKILL_KEYS.map((skill) => (
                  <option key={skill} value={skill}>
                    {formatSkillName(skill)}
                  </option>
                ))}
              </optgroup>
              {tagTarget === 'grant.proficiency' && (
                <optgroup label="Saving Throws">
                  {ABILITY_KEYS.map((key) => (
                    <option key={key} value={`save.${key}`}>
                      {key.toUpperCase()} Save
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          ) : (
            <>
              <select
                aria-label="Modifier stacking"
                className="tc-homebrew__select"
                style={{ width: 'auto' }}
                value={tagStacking}
                onChange={(e) => setTagStacking(e.target.value as StackingRule)}
              >
                <option value="stack">Stack</option>
                <option value="highest">Highest</option>
                <option value="override">Override</option>
                <option value="advantage">Advantage</option>
                <option value="disadvantage">Disadvantage</option>
              </select>
              {tagStacking !== 'advantage' && tagStacking !== 'disadvantage' && (
                <NumberSpinner
                  ariaLabel="Modifier value"
                  min={-99}
                  max={99}
                  value={tagValue}
                  onChange={setTagValue}
                />
              )}
            </>
          )}
          <input
            aria-label="Optional condition"
            placeholder="Condition (e.g. armored)"
            className="tc-homebrew__input"
            style={{ width: 150 }}
            value={tagCondition}
            onChange={(e) => setTagCondition(e.target.value)}
          />
          <Button size="sm" onClick={appendTagClause}>
            <Plus size={14} aria-hidden="true" />
            <span>Add Tag</span>
          </Button>
        </div>

        <div className="tc-homebrew__pills">
          {QUICK_TAGS.map((tag) => (
            <Button
              key={tag}
              size="sm"
              variant="ghost"
              onClick={() => setShorthand((prev) => (prev.trim() ? `${prev.trim()}\n${tag}` : tag))}
            >
              {tag}
            </Button>
          ))}
        </div>

        <textarea
          aria-label="Modifier shorthand rules"
          className="tc-homebrew__textarea"
          value={shorthand}
          onChange={(e) => setShorthand(e.target.value)}
          placeholder="e.g. +1 ac while armored"
        />

        <div className="tc-homebrew__preview">
          <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
            <strong>Live Smart Preview ({activeCharacter ? activeCharacter.name : 'No Character'})</strong>
            <Badge tone="primary">{parsed.modifiers.length} modifier(s)</Badge>
          </div>
          {parsed.summary.length > 0 && (
            <div className="tc-homebrew__pills">
              {parsed.summary.map((line, i) => (
                <Badge key={i} tone="success">
                  {line}
                </Badge>
              ))}
            </div>
          )}
          {parsed.unrecognized.length > 0 && (
            <p className="tc-homebrew__error">Unrecognized: {parsed.unrecognized.join('; ')}</p>
          )}
          {previewDeltas.length > 0 ? (
            <div className="tc-homebrew__pills">
              {previewDeltas.map((delta) => (
                <StatChip
                  key={delta.key}
                  label={delta.label}
                  value={delta.value}
                  sublabel={delta.sublabel}
                />
              ))}
            </div>
          ) : (
            <p className="tc-homebrew__muted">No immediate stat delta on active character (may be conditional).</p>
          )}
        </div>

        <div className="tc-homebrew__actions">
          <Button
            size="sm"
            variant="primary"
            disabled={!activeCharacter || parsed.modifiers.length === 0}
            onClick={handleApplyToCharacter}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Apply to Active Character</span>
          </Button>
          {onAddToPack && (
            <Button
              size="sm"
              variant="secondary"
              disabled={!ruleName.trim() || parsed.modifiers.length === 0}
              onClick={() => onAddToPack(ruleName.trim(), parsed.summary.join('; '), parsed.modifiers)}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Save Feat to Active Pack</span>
            </Button>
          )}
        </div>
      </div>
  );

  return embedded ? content : <Card title={title}>{content}</Card>;
}
