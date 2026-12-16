import { ListChecks, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, DetailsDisclosure, NumberSpinner } from '@/components/ui';
import {
  ABILITY_RULE_OPTIONS,
  CAST_FREQUENCY_OPTIONS,
  CHOICE_KIND_OPTIONS,
  SPELLCASTING_CLASS_OPTIONS,
  formatGrantChoicePreview,
} from '@/features/homebrew/forms/grantChoicePreviewUtils';
import type {
  SpellcastingAbilityRule,
  TraitChoiceGrant,
  TraitChoiceKind,
  TraitSpellGrant,
} from '@/types';

export interface GrantChoiceValue {
  spellGrants: TraitSpellGrant[];
  choices: TraitChoiceGrant[];
}

export interface GrantChoiceEditorProps {
  spellGrants: TraitSpellGrant[];
  choices: TraitChoiceGrant[];
  onChange: (next: GrantChoiceValue) => void;
  title?: string;
  defaultOpen?: boolean;
}

export function GrantChoiceEditor({
  spellGrants,
  choices,
  onChange,
  title = 'Grants & Player Choices',
  defaultOpen = true,
}: GrantChoiceEditorProps) {
  const totalCount = spellGrants.length + choices.length;
  const previewLines = formatGrantChoicePreview(spellGrants, choices);

  const addSpellGrant = () => {
    onChange({
      spellGrants: [...spellGrants, { count: 1, spellLevel: 0, spellList: 'any' }],
      choices,
    });
  };

  const updateSpellGrant = (idx: number, patch: Partial<TraitSpellGrant>) => {
    onChange({
      spellGrants: spellGrants.map((g, i) => (i === idx ? { ...g, ...patch } : g)),
      choices,
    });
  };

  const removeSpellGrant = (idx: number) => {
    onChange({
      spellGrants: spellGrants.filter((_, i) => i !== idx),
      choices,
    });
  };

  const addChoice = () => {
    onChange({
      spellGrants,
      choices: [...choices, { kind: 'skill', count: 1 }],
    });
  };

  const updateChoice = (idx: number, patch: Partial<TraitChoiceGrant>) => {
    onChange({
      spellGrants,
      choices: choices.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    });
  };

  const removeChoice = (idx: number) => {
    onChange({
      spellGrants,
      choices: choices.filter((_, i) => i !== idx),
    });
  };

  return (
    <DetailsDisclosure
      defaultOpen={defaultOpen}
      summary={
        <div className="tc-homebrew__actions">
          <span>{title}</span>
          <Badge tone={totalCount > 0 ? 'primary' : 'neutral'}>{totalCount}</Badge>
        </div>
      }
    >
      <div className="tc-homebrew__stack">
        <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
          <span className="tc-homebrew__label">Spell Grants ({spellGrants.length})</span>
          <Button size="sm" variant="secondary" onClick={addSpellGrant}>
            <Plus size={14} aria-hidden="true" />
            <span>Add Spell Grant</span>
          </Button>
        </div>

        {spellGrants.map((grant, idx) => (
          <div key={idx} className="tc-homebrew__preview">
            <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
              <Badge tone="primary">
                <Sparkles size={12} aria-hidden="true" />
                <span>Spell Grant #{idx + 1}</span>
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove spell grant ${idx + 1}`}
                onClick={() => removeSpellGrant(idx)}
              >
                <Trash2 size={14} aria-hidden="true" />
              </Button>
            </div>
            <div className="tc-homebrew__field-grid">
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Fixed Spell Name (optional)</span>
                <input
                  aria-label={`Spell grant ${idx + 1} name`}
                  placeholder="Leave blank for pool pick"
                  className="tc-homebrew__input"
                  value={grant.spellName ?? ''}
                  onChange={(e) =>
                    updateSpellGrant(idx, {
                      spellName: e.target.value.trim() ? e.target.value : undefined,
                    })
                  }
                />
              </label>
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Count</span>
                <NumberSpinner
                  ariaLabel={`Spell grant ${idx + 1} count`}
                  min={1}
                  max={10}
                  value={grant.count ?? 1}
                  onChange={(count) => updateSpellGrant(idx, { count })}
                />
              </label>
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Spell Level</span>
                <select
                  aria-label={`Spell grant ${idx + 1} level`}
                  className="tc-homebrew__select"
                  value={grant.spellLevel === undefined ? '' : String(grant.spellLevel)}
                  onChange={(e) =>
                    updateSpellGrant(idx, {
                      spellLevel:
                        e.target.value === '' ? undefined : Number.parseInt(e.target.value, 10),
                    })
                  }
                >
                  <option value="">Any Level</option>
                  <option value="0">Cantrip (0)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                    <option key={lvl} value={String(lvl)}>
                      Level {lvl}
                    </option>
                  ))}
                </select>
              </label>
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Class Spell List</span>
                <select
                  aria-label={`Spell grant ${idx + 1} list`}
                  className="tc-homebrew__select"
                  value={grant.spellList ?? 'any'}
                  onChange={(e) => updateSpellGrant(idx, { spellList: e.target.value })}
                >
                  <option value="any">Any Class</option>
                  {SPELLCASTING_CLASS_OPTIONS.map((cls) => (
                    <option key={cls.id} value={cls.name}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Cast Frequency</span>
                <select
                  aria-label={`Spell grant ${idx + 1} frequency`}
                  className="tc-homebrew__select"
                  value={grant.castFrequency ?? ''}
                  onChange={(e) =>
                    updateSpellGrant(idx, {
                      castFrequency: (e.target.value || undefined) as TraitSpellGrant['castFrequency'],
                    })
                  }
                >
                  {CAST_FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Ability Rule</span>
                <select
                  aria-label={`Spell grant ${idx + 1} ability rule`}
                  className="tc-homebrew__select"
                  value={grant.abilityRule ?? ''}
                  onChange={(e) =>
                    updateSpellGrant(idx, {
                      abilityRule: (e.target.value || undefined) as SpellcastingAbilityRule | undefined,
                    })
                  }
                >
                  {ABILITY_RULE_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label
              className="tc-homebrew__checkbox-pill"
              data-checked={grant.alwaysPrepared ? 'true' : 'false'}
              style={{ alignSelf: 'flex-start' }}
            >
              <input
                type="checkbox"
                checked={Boolean(grant.alwaysPrepared)}
                onChange={(e) =>
                  updateSpellGrant(idx, { alwaysPrepared: e.target.checked || undefined })
                }
              />
              <span>Always Prepared</span>
            </label>
          </div>
        ))}

        <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
          <span className="tc-homebrew__label">Player Choices ({choices.length})</span>
          <Button size="sm" variant="secondary" onClick={addChoice}>
            <Plus size={14} aria-hidden="true" />
            <span>Add Choice</span>
          </Button>
        </div>

        {choices.map((choice, idx) => (
          <div key={idx} className="tc-homebrew__preview">
            <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
              <Badge tone="primary">
                <ListChecks size={12} aria-hidden="true" />
                <span>Choice #{idx + 1}</span>
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove choice ${idx + 1}`}
                onClick={() => removeChoice(idx)}
              >
                <Trash2 size={14} aria-hidden="true" />
              </Button>
            </div>
            <div className="tc-homebrew__field-grid">
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Choice Kind</span>
                <select
                  aria-label={`Choice ${idx + 1} kind`}
                  className="tc-homebrew__select"
                  value={choice.kind}
                  onChange={(e) =>
                    updateChoice(idx, { kind: e.target.value as TraitChoiceKind })
                  }
                >
                  {CHOICE_KIND_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Pick Count</span>
                <NumberSpinner
                  ariaLabel={`Choice ${idx + 1} count`}
                  min={1}
                  max={10}
                  value={choice.count}
                  onChange={(count) => updateChoice(idx, { count })}
                />
              </label>
              {(choice.kind === 'skill' || choice.kind === 'tool') && (
                <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                  <span className="tc-homebrew__label">Proficiency Level</span>
                  <select
                    aria-label={`Choice ${idx + 1} proficiency level`}
                    className="tc-homebrew__select"
                    value={choice.proficiencyLevel ?? ''}
                    onChange={(e) =>
                      updateChoice(idx, {
                        proficiencyLevel: (e.target.value || undefined) as
                          | TraitChoiceGrant['proficiencyLevel']
                          | undefined,
                      })
                    }
                  >
                    <option value="">Default</option>
                    <option value="proficiency">Proficiency</option>
                    <option value="expertise">Expertise</option>
                  </select>
                </label>
              )}
              <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                <span className="tc-homebrew__label">Restricted Options (comma-separated)</span>
                <input
                  aria-label={`Choice ${idx + 1} options`}
                  placeholder="Leave blank for any"
                  className="tc-homebrew__input"
                  value={(choice.options ?? []).join(', ')}
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    updateChoice(idx, { options: parsed.length > 0 ? parsed : undefined });
                  }}
                />
              </label>
              {choice.kind === 'save-advantage' && (
                <label className="tc-homebrew__stack" style={{ gap: 4 }}>
                  <span className="tc-homebrew__label">Condition / Notes (optional)</span>
                  <input
                    aria-label={`Choice ${idx + 1} notes`}
                    placeholder="e.g. against spells and other magical effects"
                    className="tc-homebrew__input"
                    value={choice.notes ?? ''}
                    onChange={(e) =>
                      updateChoice(idx, {
                        notes: e.target.value.trim() ? e.target.value : undefined,
                      })
                    }
                  />
                </label>
              )}
            </div>
          </div>
        ))}

        <div className="tc-homebrew__preview" aria-label="Choice Preview">
          <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
            <span className="tc-homebrew__label">Choice Preview</span>
            <Badge tone={previewLines.length > 0 ? 'success' : 'neutral'}>
              {previewLines.length} rule(s)
            </Badge>
          </div>
          {previewLines.length === 0 ? (
            <span className="tc-homebrew__muted">
              No spell grants or player choices attached yet.
            </span>
          ) : (
            <div className="tc-homebrew__pills">
              {previewLines.map((line, i) => (
                <Badge key={`${line}-${i}`} tone="primary">
                  {line}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </DetailsDisclosure>
  );
}
