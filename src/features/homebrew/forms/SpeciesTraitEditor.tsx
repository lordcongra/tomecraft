import { useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { TraitImpactPreview } from '@/features/homebrew/forms/TraitImpactPreview';
import { getTraitMetadataBadges } from '@/features/homebrew/workshopImportUtils';
import type { ActionEconomy, SpeciesSubTrait, SpeciesTraitCategory, SpeciesTraitDetail } from '@/types';
import { parseModifierRules } from '@/utils/modifierParser';

const TRAIT_CATEGORIES: ReadonlyArray<{ value: SpeciesTraitCategory; label: string }> = [
  { value: 'combat', label: 'Combat' },
  { value: 'exploration', label: 'Exploration' },
  { value: 'roleplaying', label: 'Roleplaying' },
  { value: 'general', label: 'General' },
];

const ACTION_ECONOMY_OPTIONS: ReadonlyArray<{ value: ActionEconomy | ''; label: string }> = [
  { value: '', label: 'Passive / None' },
  { value: 'action', label: 'Action' },
  { value: 'bonus-action', label: 'Bonus Action' },
  { value: 'reaction', label: 'Reaction' },
  { value: 'free', label: 'Free' },
];

export interface SpeciesTraitEditorProps {
  traits: SpeciesTraitDetail[];
  savedTraits?: SpeciesTraitDetail[];
  onChange: (next: SpeciesTraitDetail[]) => void;
  onParseMarkdown?: (trait: SpeciesTraitDetail) => void;
}

export function SpeciesTraitEditor({
  traits,
  savedTraits = [],
  onChange,
  onParseMarkdown,
}: SpeciesTraitEditorProps) {
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<SpeciesTraitCategory>('combat');
  const [newDescription, setNewDescription] = useState('');
  const [newShorthand, setNewShorthand] = useState('');
  const [selectedSavedTraitId, setSelectedSavedTraitId] = useState('');

  const handleAddTrait = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const id = `trait-${Date.now().toString(36)}-${traits.length}`;
    const parsed = parseModifierRules(newShorthand, {
      sourceId: id,
      sourceLabel: trimmed,
    });
    const nextTrait: SpeciesTraitDetail = {
      id,
      name: trimmed,
      category: newCategory,
      description: newDescription.trim(),
      modifiers: parsed.modifiers,
    };
    onChange([...traits, nextTrait]);
    setNewName('');
    setNewDescription('');
    setNewShorthand('');
  };

  const handleAttachSavedTrait = () => {
    const targetId = selectedSavedTraitId || savedTraits[0]?.id;
    const found = savedTraits.find((t) => t.id === targetId);
    if (!found) return;
    const attached: SpeciesTraitDetail = {
      ...found,
      id: `trait-${Date.now().toString(36)}-${traits.length}`,
    };
    onChange([...traits, attached]);
  };

  const handleUpdateTrait = (id: string, patch: Partial<SpeciesTraitDetail>) => {
    onChange(traits.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleRemoveTrait = (id: string) => {
    onChange(traits.filter((t) => t.id !== id));
  };

  const handleAddSubTrait = (trait: SpeciesTraitDetail) => {
    const existing = trait.subTraits ?? [];
    const nextSub: SpeciesSubTrait = {
      id: `${trait.id}-sub-${existing.length}-${Date.now().toString(36)}`,
      name: 'New Sub-Trait',
      description: '',
      modifiers: [],
    };
    handleUpdateTrait(trait.id, { subTraits: [...existing, nextSub] });
  };

  const handleUpdateSubTrait = (
    trait: SpeciesTraitDetail,
    subId: string,
    patch: Partial<SpeciesSubTrait>,
  ) => {
    const nextSubs = (trait.subTraits ?? []).map((s) => (s.id === subId ? { ...s, ...patch } : s));
    handleUpdateTrait(trait.id, { subTraits: nextSubs });
  };

  const handleRemoveSubTrait = (trait: SpeciesTraitDetail, subId: string) => {
    const nextSubs = (trait.subTraits ?? []).filter((s) => s.id !== subId);
    handleUpdateTrait(trait.id, { subTraits: nextSubs.length > 0 ? nextSubs : undefined });
  };

  return (
    <div className="tc-homebrew__stack">
      <span className="tc-homebrew__label">
        Structured Traits by Sub-Category ({traits.length})
      </span>

      <div className="tc-homebrew__preview">
        <div className="tc-homebrew__field-grid">
          <label className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Trait Name</span>
            <input
              aria-label="New species trait name"
              placeholder="e.g. Fey Resilience"
              className="tc-homebrew__input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </label>
          <label className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Sub-Category</span>
            <select
              aria-label="New species trait category"
              className="tc-homebrew__select"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as SpeciesTraitCategory)}
            >
              {TRAIT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Trait Description</span>
          <input
            aria-label="New species trait description"
            placeholder="Describe what this trait does..."
            className="tc-homebrew__input"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />
        </label>

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Trait Modifier Shorthand (optional)</span>
          <input
            aria-label="New species trait modifiers"
            placeholder="e.g. +2 initiative; advantage all saves"
            className="tc-homebrew__input"
            value={newShorthand}
            onChange={(e) => setNewShorthand(e.target.value)}
          />
        </label>

        <div className="tc-homebrew__actions">
          <Button
            size="sm"
            variant="secondary"
            disabled={!newName.trim()}
            onClick={handleAddTrait}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Trait</span>
          </Button>
        </div>

        {savedTraits.length > 0 && (
          <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
            <select
              aria-label="Attach saved trait"
              className="tc-homebrew__select"
              style={{ flex: 1 }}
              value={selectedSavedTraitId || savedTraits[0]?.id || ''}
              onChange={(e) => setSelectedSavedTraitId(e.target.value)}
            >
              {savedTraits.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.category})
                </option>
              ))}
            </select>
            <Button size="sm" variant="secondary" onClick={handleAttachSavedTrait}>
              <Plus size={14} aria-hidden="true" />
              <span>Attach Saved Trait</span>
            </Button>
          </div>
        )}
      </div>

      {TRAIT_CATEGORIES.map((cat) => {
        const groupTraits = traits.filter((t) => t.category === cat.value);
        if (groupTraits.length === 0) return null;
        return (
          <div key={cat.value} className="tc-homebrew__stack" style={{ gap: 6 }}>
            <div className="tc-homebrew__actions">
              <Badge tone="primary">{cat.label} Traits</Badge>
              <span className="tc-homebrew__muted">{groupTraits.length}</span>
            </div>
            {groupTraits.map((trait) => {
              const metadataBadges = getTraitMetadataBadges(trait);
              const spellGrantNames = new Set(
                (trait.spellGrants ?? []).map((g) => g.spellName?.toLowerCase()).filter(Boolean),
              );
              const legacySpells = (trait.grantedSpells ?? []).filter(
                (s) => !spellGrantNames.has(s.toLowerCase()),
              );

              return (
              <div
                key={trait.id}
                className="tc-homebrew__row"
                style={{ flexDirection: 'column', alignItems: 'stretch' }}
              >
                <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
                  <div className="tc-homebrew__actions" style={{ flex: 1 }}>
                    <input
                      aria-label={`Edit trait name ${trait.name}`}
                      className="tc-homebrew__input"
                      style={{ flex: 1, minWidth: 140 }}
                      value={trait.name}
                      onChange={(e) => handleUpdateTrait(trait.id, { name: e.target.value })}
                    />
                    <select
                      aria-label={`Edit trait category ${trait.name}`}
                      className="tc-homebrew__select"
                      style={{ width: 130 }}
                      value={trait.category}
                      onChange={(e) =>
                        handleUpdateTrait(trait.id, {
                          category: e.target.value as SpeciesTraitCategory,
                        })
                      }
                    >
                      {TRAIT_CATEGORIES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`Edit trait action economy ${trait.name}`}
                      className="tc-homebrew__select"
                      style={{ width: 120 }}
                      value={trait.actionEconomy ?? ''}
                      onChange={(e) =>
                        handleUpdateTrait(trait.id, {
                          actionEconomy: (e.target.value || undefined) as ActionEconomy | undefined,
                        })
                      }
                    >
                      {ACTION_ECONOMY_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove trait ${trait.name}`}
                    onClick={() => handleRemoveTrait(trait.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
                <input
                  aria-label={`Edit trait description ${trait.name}`}
                  className="tc-homebrew__input"
                  value={trait.description}
                  placeholder="Trait description..."
                  onChange={(e) => handleUpdateTrait(trait.id, { description: e.target.value })}
                />
                {(legacySpells.length > 0 || metadataBadges.length > 0) && (
                  <div className="tc-homebrew__pills">
                    {legacySpells.map((spell) => (
                      <Badge key={spell} tone="primary">
                        Spell: {spell}
                      </Badge>
                    ))}
                    {metadataBadges.map((b) => (
                      <Badge key={b.key} tone={b.tone}>
                        {b.label}
                      </Badge>
                    ))}
                  </div>
                )}
                {trait.modifiers.length > 0 && (
                  <span className="tc-homebrew__muted">
                    {trait.modifiers.length} modifier(s) attached
                  </span>
                )}
                <TraitImpactPreview trait={trait} />
                {(trait.subTraits ?? []).length > 0 && (
                  <div
                    className="tc-homebrew__stack"
                    style={{ gap: 6, paddingLeft: 12, borderLeft: '2px solid var(--primary)' }}
                  >
                    {(trait.subTraits ?? []).map((sub) => (
                      <div key={sub.id} className="tc-homebrew__stack" style={{ gap: 4 }}>
                        <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
                          <input
                            aria-label={`Edit sub-trait name ${sub.name}`}
                            className="tc-homebrew__input"
                            style={{ flex: 1 }}
                            value={sub.name}
                            onChange={(e) =>
                              handleUpdateSubTrait(trait, sub.id, { name: e.target.value })
                            }
                          />
                          <select
                            aria-label={`Edit sub-trait action economy ${sub.name}`}
                            className="tc-homebrew__select"
                            style={{ width: 120 }}
                            value={sub.actionEconomy ?? ''}
                            onChange={(e) =>
                              handleUpdateSubTrait(trait, sub.id, {
                                actionEconomy: (e.target.value || undefined) as
                                  | ActionEconomy
                                  | undefined,
                              })
                            }
                          >
                            {ACTION_ECONOMY_OPTIONS.map((opt) => (
                              <option key={opt.label} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Remove sub-trait ${sub.name}`}
                            onClick={() => handleRemoveSubTrait(trait, sub.id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </Button>
                        </div>
                        <input
                          aria-label={`Edit sub-trait description ${sub.name}`}
                          className="tc-homebrew__input"
                          value={sub.description}
                          placeholder="Sub-trait description..."
                          onChange={(e) =>
                            handleUpdateSubTrait(trait, sub.id, { description: e.target.value })
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
                <div className="tc-homebrew__actions">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleAddSubTrait(trait)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Add Sub-Trait</span>
                  </Button>
                  {onParseMarkdown && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onParseMarkdown(trait)}
                    >
                      <FileText size={14} aria-hidden="true" />
                      <span>Parse Markdown</span>
                    </Button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
