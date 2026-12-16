import { useMemo, useState } from 'react';
import { Info, Plus, X } from 'lucide-react';
import { Badge, Button, NumberSpinner } from '@/components/ui';
import { modifiersToShorthand } from '@/features/homebrew/workshopEntryLoaderUtils';
import type { SpeciesTraitDetail } from '@/types';

export interface SpeciesDraft {
  creatureType: string;
  speed: number;
  size: 'Small' | 'Medium' | 'Small or Medium';
  darkvision: number;
  traitsText: string;
  traitDetails: SpeciesTraitDetail[];
}

export function SpeciesAuthorFields({
  draft,
  savedTraits = [],
  onChange,
}: {
  draft: SpeciesDraft;
  savedTraits?: SpeciesTraitDetail[];
  onChange: (next: SpeciesDraft) => void;
  onImportShorthand?: (shorthand: string, ruleName?: string) => void;
}) {
  const [selectedTraitId, setSelectedTraitId] = useState('');
  const [inspectedTraitId, setInspectedTraitId] = useState<string | null>(null);

  const attachedNames = useMemo(
    () => new Set(draft.traitDetails.map((t) => t.name.trim().toLowerCase())),
    [draft.traitDetails],
  );

  const availableTraits = useMemo(
    () => savedTraits.filter((t) => !attachedNames.has(t.name.trim().toLowerCase())),
    [savedTraits, attachedNames],
  );

  const effectiveSelectedId =
    availableTraits.find((t) => t.id === selectedTraitId)?.id ?? availableTraits[0]?.id ?? '';

  const inspectedTrait = useMemo(
    () => draft.traitDetails.find((t) => t.id === inspectedTraitId) ?? null,
    [draft.traitDetails, inspectedTraitId],
  );

  const handleAttachTrait = () => {
    const found = availableTraits.find((t) => t.id === effectiveSelectedId);
    if (!found) return;
    const attached: SpeciesTraitDetail = {
      ...found,
      id: found.id || `trait-${Date.now().toString(36)}-${draft.traitDetails.length}`,
    };
    const nextDetails = [...draft.traitDetails, attached];
    onChange({
      ...draft,
      traitsText: nextDetails.map((t) => t.name).join(', '),
      traitDetails: nextDetails,
    });
    setSelectedTraitId('');
  };

  const handleRemoveTrait = (traitId: string) => {
    const nextDetails = draft.traitDetails.filter((t) => t.id !== traitId);
    if (inspectedTraitId === traitId) {
      setInspectedTraitId(null);
    }
    onChange({
      ...draft,
      traitsText: nextDetails.map((t) => t.name).join(', '),
      traitDetails: nextDetails,
    });
  };

  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__field-grid">
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Creature Type</span>
          <input
            aria-label="Workshop species creature type"
            placeholder="e.g. Humanoid, Fey"
            className="tc-homebrew__input"
            value={draft.creatureType}
            onChange={(e) => onChange({ ...draft, creatureType: e.target.value })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Walk Speed (ft)</span>
          <NumberSpinner
            ariaLabel="Workshop species speed"
            min={5}
            max={120}
            step={5}
            value={draft.speed}
            onChange={(speed) => onChange({ ...draft, speed })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Size</span>
          <select
            aria-label="Workshop species size"
            className="tc-homebrew__select"
            value={draft.size}
            onChange={(e) =>
              onChange({ ...draft, size: e.target.value as SpeciesDraft['size'] })
            }
          >
            <option value="Medium">Medium</option>
            <option value="Small">Small</option>
            <option value="Small or Medium">Small or Medium</option>
          </select>
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Darkvision (ft)</span>
          <NumberSpinner
            ariaLabel="Workshop species darkvision"
            min={0}
            max={120}
            step={30}
            value={draft.darkvision}
            onChange={(darkvision) => onChange({ ...draft, darkvision })}
          />
        </label>
      </div>

      <div className="tc-homebrew__stack" style={{ gap: 6 }}>
        <span className="tc-homebrew__label">
          Species Traits ({draft.traitDetails.length})
        </span>

        {savedTraits.length === 0 ? (
          <p className="tc-homebrew__muted">
            No saved traits yet. Author traits in the Trait tab to attach them here.
          </p>
        ) : availableTraits.length === 0 ? (
          <p className="tc-homebrew__muted">All saved workshop traits are attached.</p>
        ) : (
          <div className="tc-homebrew__actions">
            <select
              aria-label="Attach saved trait"
              className="tc-homebrew__select"
              style={{ flex: 1 }}
              value={effectiveSelectedId}
              onChange={(e) => setSelectedTraitId(e.target.value)}
            >
              {availableTraits.map((trait) => (
                <option key={trait.id} value={trait.id}>
                  {trait.name} ({trait.category})
                </option>
              ))}
            </select>
            <Button size="sm" variant="secondary" onClick={handleAttachTrait}>
              <Plus size={14} aria-hidden="true" />
              <span>Attach Trait</span>
            </Button>
          </div>
        )}

        {draft.traitDetails.length > 0 && (
          <div className="tc-homebrew__pills" role="list" aria-label="Attached species traits">
            {draft.traitDetails.map((trait) => {
              const modSummary =
                trait.modifiers.length > 0
                  ? modifiersToShorthand(trait.modifiers).replace(/\n/g, '; ')
                  : 'No modifiers';
              const tooltip = `${trait.category}: ${trait.description || 'No description'} (${modSummary})`;
              return (
                <div
                  key={trait.id}
                  role="listitem"
                  className="tc-homebrew__trait-chip"
                  data-active={inspectedTraitId === trait.id ? 'true' : 'false'}
                >
                  <span>{trait.name}</span>
                  <button
                    type="button"
                    className="tc-homebrew__chip-btn"
                    aria-label={`Inspect trait ${trait.name}`}
                    title={tooltip}
                    onClick={() =>
                      setInspectedTraitId((prev) => (prev === trait.id ? null : trait.id))
                    }
                  >
                    <Info size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="tc-homebrew__chip-btn"
                    aria-label={`Remove trait ${trait.name}`}
                    title={`Remove ${trait.name}`}
                    onClick={() => handleRemoveTrait(trait.id)}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {inspectedTrait && (
          <div className="tc-homebrew__preview" role="region" aria-label={`Trait details for ${inspectedTrait.name}`}>
            <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
              <div className="tc-homebrew__actions">
                <strong>{inspectedTrait.name}</strong>
                <Badge tone="primary">{inspectedTrait.category}</Badge>
              </div>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Close trait details"
                onClick={() => setInspectedTraitId(null)}
              >
                <X size={14} aria-hidden="true" />
              </Button>
            </div>
            <p className="tc-homebrew__muted">
              {inspectedTrait.description || 'No description provided.'}
            </p>
            {inspectedTrait.modifiers.length > 0 ? (
              <div className="tc-homebrew__pills">
                {modifiersToShorthand(inspectedTrait.modifiers)
                  .split('\n')
                  .filter(Boolean)
                  .map((line, i) => (
                    <Badge key={i} tone="success">
                      {line}
                    </Badge>
                  ))}
              </div>
            ) : (
              <span className="tc-homebrew__muted">No stat modifiers attached.</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
