import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import {
  ALL_SKILL_SLUGS,
  applyGrantResolution,
  filterSpellsForGrant,
  formatSkillLabel,
  parseResolvedTokensToInput,
  type GrantResolutionInput,
  type GrantSource,
} from '@/features/build/grantResolverUtils';
import type { Character } from '@/types';
import type { CatalogSpell } from '@/utils/catalogResolver';
import { ABILITY_KEYS } from '@/utils/statResolver';

export interface ChoiceResolverModalProps {
  open: boolean;
  source: GrantSource | null;
  character: Character;
  spellCatalog: readonly CatalogSpell[];
  onClose: () => void;
  onApply: (nextCharacter: Character) => void;
}

const CASTING_ABILITIES: ReadonlyArray<'int' | 'wis' | 'cha'> = ['int', 'wis', 'cha'];

export function ChoiceResolverModal({
  open,
  source,
  character,
  spellCatalog,
  onClose,
  onApply,
}: ChoiceResolverModalProps) {
  const [input, setInput] = useState<GrantResolutionInput>({
    spellsByGrantIndex: {},
    choicesByIndex: {},
  });

  useEffect(() => {
    if (!open || !source) return;
    setInput(parseResolvedTokensToInput(source, character.resolvedChoices?.[source.sourceKey]));
  }, [open, source, character.resolvedChoices]);

  if (!source) return null;

  const needsCastingAbility = source.spellGrants.some((g) => g.abilityRule === 'choice');

  const toggleSpell = (grantIndex: number, spellId: string, maxCount: number) => {
    setInput((prev) => {
      const current = prev.spellsByGrantIndex[grantIndex] ?? [];
      if (current.includes(spellId)) {
        return {
          ...prev,
          spellsByGrantIndex: {
            ...prev.spellsByGrantIndex,
            [grantIndex]: current.filter((id) => id !== spellId),
          },
        };
      }
      const next = maxCount === 1 ? [spellId] : current.length < maxCount ? [...current, spellId] : current;
      return {
        ...prev,
        spellsByGrantIndex: { ...prev.spellsByGrantIndex, [grantIndex]: next },
      };
    });
  };

  const toggleChoiceOption = (choiceIndex: number, option: string, maxCount: number) => {
    setInput((prev) => {
      const current = prev.choicesByIndex[choiceIndex] ?? [];
      if (current.includes(option)) {
        return {
          ...prev,
          choicesByIndex: {
            ...prev.choicesByIndex,
            [choiceIndex]: current.filter((v) => v !== option),
          },
        };
      }
      const next = maxCount === 1 ? [option] : current.length < maxCount ? [...current, option] : current;
      return {
        ...prev,
        choicesByIndex: { ...prev.choicesByIndex, [choiceIndex]: next },
      };
    });
  };

  const setAbilitySlot = (choiceIndex: number, slotIndex: number, value: string, totalSlots: number) => {
    setInput((prev) => {
      const current = [...(prev.choicesByIndex[choiceIndex] ?? [])];
      while (current.length < totalSlots) {
        current.push('str');
      }
      current[slotIndex] = value;
      return {
        ...prev,
        choicesByIndex: { ...prev.choicesByIndex, [choiceIndex]: current },
      };
    });
  };

  const allSpellsReady = source.spellGrants.every((grant, idx) => {
    if (grant.spellName) return true;
    const needed = grant.count ?? 1;
    return (input.spellsByGrantIndex[idx] ?? []).length === needed;
  });

  const castingReady = !needsCastingAbility || Boolean(input.spellcastingAbility);

  const allChoicesReady = source.choices.every((choice, idx) => {
    const picks = (input.choicesByIndex[idx] ?? []).filter((v) => v.trim().length > 0);
    return picks.length === choice.count;
  });

  const canApply = allSpellsReady && castingReady && allChoicesReady;

  const handleConfirm = () => {
    if (!canApply) return;
    const updated = applyGrantResolution(character, source, input, spellCatalog);
    onApply(updated);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={`Configure ${source.label}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" disabled={!canApply} onClick={handleConfirm}>
            <Check size={14} aria-hidden="true" />
            <span>Apply Choices</span>
          </Button>
        </>
      }
    >
      <div className="tc-build__list">
        {source.spellGrants.map((grant, idx) => {
          const count = grant.count ?? 1;
          const pool = filterSpellsForGrant(spellCatalog, grant);
          const selected = input.spellsByGrantIndex[idx] ?? [];

          if (grant.spellName) {
            return (
              <div key={`sg-${idx}`} className="tc-build__choice-block">
                <div className="tc-build__row-info">
                  <span className="tc-build__label">Fixed Spell</span>
                  <Badge tone="primary">{grant.spellName}</Badge>
                  {grant.castFrequency && <Badge tone="neutral">{grant.castFrequency}</Badge>}
                </div>
              </div>
            );
          }

          const listLabel = grant.spellList && grant.spellList !== 'any' ? `${grant.spellList} ` : '';
          const levelLabel = grant.spellLevel === 0 ? 'Cantrip' : `Level ${grant.spellLevel ?? 1} Spell`;

          return (
            <div key={`sg-${idx}`} className="tc-build__choice-block">
              <div className="tc-build__row-top">
                <span className="tc-build__label">
                  Choose {count} {listLabel}
                  {levelLabel}
                  {count > 1 ? 's' : ''}
                </span>
                <div className="tc-build__row-info">
                  {grant.schools && grant.schools.length > 0 && (
                    <Badge tone="neutral">{grant.schools.join(' / ')}</Badge>
                  )}
                  {grant.castFrequency && <Badge tone="neutral">{grant.castFrequency}</Badge>}
                  <Badge tone={selected.length === count ? 'success' : 'warning'}>
                    {selected.length} / {count}
                  </Badge>
                </div>
              </div>
              {pool.length === 0 ? (
                <p className="tc-build__muted">No matching spells found in catalog.</p>
              ) : (
                <div className="tc-build__pills">
                  {pool.map((spell) => {
                    const active = selected.includes(spell.id);
                    const disabled = !active && count > 1 && selected.length >= count;
                    return (
                      <Button
                        key={spell.id}
                        size="sm"
                        variant={active ? 'primary' : 'ghost'}
                        disabled={disabled}
                        onClick={() => toggleSpell(idx, spell.id, count)}
                      >
                        {spell.name}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {needsCastingAbility && (
          <div className="tc-build__choice-block">
            <div className="tc-build__row-top">
              <span className="tc-build__label">Spellcasting Ability</span>
              <Badge tone={input.spellcastingAbility ? 'success' : 'warning'}>
                {input.spellcastingAbility ? input.spellcastingAbility.toUpperCase() : 'Required'}
              </Badge>
            </div>
            <div className="tc-build__pills">
              {CASTING_ABILITIES.map((ab) => (
                <Button
                  key={ab}
                  size="sm"
                  variant={input.spellcastingAbility === ab ? 'primary' : 'ghost'}
                  onClick={() => setInput((prev) => ({ ...prev, spellcastingAbility: ab }))}
                >
                  {ab.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>
        )}

        {source.choices.map((choice, idx) => {
          const selected = input.choicesByIndex[idx] ?? [];

          if (choice.kind === 'ability') {
            const options = choice.options ?? [...ABILITY_KEYS];
            if (choice.count > 1) {
              return (
                <div key={`ch-${idx}`} className="tc-build__choice-block">
                  <div className="tc-build__row-top">
                    <span className="tc-build__label">Ability Score Increases (+1 each)</span>
                    <Badge tone={selected.length === choice.count ? 'success' : 'warning'}>
                      {selected.length} / {choice.count}
                    </Badge>
                  </div>
                  <div className="tc-build__field-grid">
                    {Array.from({ length: choice.count }).map((_, slotIdx) => (
                      <select
                        key={slotIdx}
                        aria-label={`Ability increase ${slotIdx + 1}`}
                        className="tc-build__select"
                        value={selected[slotIdx] ?? ''}
                        onChange={(e) => setAbilitySlot(idx, slotIdx, e.target.value, choice.count)}
                      >
                        <option value="">Select ability...</option>
                        {options.map((ab) => (
                          <option key={ab} value={ab}>
                            +1 {ab.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <div key={`ch-${idx}`} className="tc-build__choice-block">
                <div className="tc-build__row-top">
                  <span className="tc-build__label">Choose Ability (+1)</span>
                  <Badge tone={selected.length === 1 ? 'success' : 'warning'}>
                    {selected.length} / 1
                  </Badge>
                </div>
                <div className="tc-build__pills">
                  {options.map((ab) => (
                    <Button
                      key={ab}
                      size="sm"
                      variant={selected.includes(ab) ? 'primary' : 'ghost'}
                      onClick={() => toggleChoiceOption(idx, ab, 1)}
                    >
                      +1 {ab.toUpperCase()}
                    </Button>
                  ))}
                </div>
              </div>
            );
          }

          if (choice.kind === 'save-advantage') {
            const options = choice.options ?? [...ABILITY_KEYS];
            return (
              <div key={`ch-${idx}`} className="tc-build__choice-block">
                <div className="tc-build__row-top">
                  <span className="tc-build__label">
                    Choose {choice.count > 1 ? `${choice.count} ` : ''}Saving Throw Advantage
                  </span>
                  <div className="tc-build__row-info">
                    {choice.notes && <Badge tone="neutral">{choice.notes}</Badge>}
                    <Badge tone={selected.length === choice.count ? 'success' : 'warning'}>
                      {selected.length} / {choice.count}
                    </Badge>
                  </div>
                </div>
                <div className="tc-build__pills">
                  {options.map((ab) => {
                    const active = selected.includes(ab);
                    const disabled = !active && choice.count > 1 && selected.length >= choice.count;
                    return (
                      <Button
                        key={ab}
                        size="sm"
                        variant={active ? 'primary' : 'ghost'}
                        disabled={disabled}
                        onClick={() => toggleChoiceOption(idx, ab, choice.count)}
                      >
                        {ab.toUpperCase()} Saves
                      </Button>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (choice.kind === 'skill') {
            const options = choice.options ?? ALL_SKILL_SLUGS;
            const levelLabel = choice.proficiencyLevel === 'expertise' ? 'Expertise' : 'Proficiency';
            return (
              <div key={`ch-${idx}`} className="tc-build__choice-block">
                <div className="tc-build__row-top">
                  <span className="tc-build__label">
                    Choose {choice.count} Skill {levelLabel}
                  </span>
                  <Badge tone={selected.length === choice.count ? 'success' : 'warning'}>
                    {selected.length} / {choice.count}
                  </Badge>
                </div>
                <div className="tc-build__pills">
                  {options.map((slug) => {
                    const active = selected.includes(slug);
                    const disabled = !active && choice.count > 1 && selected.length >= choice.count;
                    return (
                      <Button
                        key={slug}
                        size="sm"
                        variant={active ? 'primary' : 'ghost'}
                        disabled={disabled}
                        onClick={() => toggleChoiceOption(idx, slug, choice.count)}
                      >
                        {formatSkillLabel(slug)}
                      </Button>
                    );
                  })}
                </div>
              </div>
            );
          }

          const options = choice.options ?? [];
          return (
            <div key={`ch-${idx}`} className="tc-build__choice-block">
              <div className="tc-build__row-top">
                <span className="tc-build__label">
                  Choose {choice.count} {choice.kind}
                </span>
                <Badge tone={selected.length === choice.count ? 'success' : 'warning'}>
                  {selected.length} / {choice.count}
                </Badge>
              </div>
              <div className="tc-build__pills">
                {options.map((opt) => {
                  const active = selected.includes(opt);
                  const disabled = !active && choice.count > 1 && selected.length >= choice.count;
                  return (
                    <Button
                      key={opt}
                      size="sm"
                      variant={active ? 'primary' : 'ghost'}
                      disabled={disabled}
                      onClick={() => toggleChoiceOption(idx, opt, choice.count)}
                    >
                      {opt}
                    </Button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
