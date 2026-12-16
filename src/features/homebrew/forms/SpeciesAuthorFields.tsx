import { useMemo, useState } from 'react';
import { Check, RefreshCw, Sparkles } from 'lucide-react';
import { Button, NumberSpinner } from '@/components/ui';
import { SpeciesTraitEditor } from '@/features/homebrew/forms/SpeciesTraitEditor';
import { TraitMarkdownModal } from '@/features/homebrew/forms/TraitMarkdownModal';
import {
  buildGuidedTraits,
  hydrateTraitDetailsFromSaved,
  isTraitEnriched,
} from '@/features/homebrew/workshopImportUtils';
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
  onImportShorthand,
}: {
  draft: SpeciesDraft;
  savedTraits?: SpeciesTraitDetail[];
  onChange: (next: SpeciesDraft) => void;
  onImportShorthand?: (shorthand: string, ruleName?: string) => void;
}) {
  const [activeTraitName, setActiveTraitName] = useState<string | null>(null);

  const guidedTraits = useMemo(
    () => buildGuidedTraits(draft.traitsText, draft.traitDetails),
    [draft.traitsText, draft.traitDetails],
  );

  const activeTrait = activeTraitName
    ? (guidedTraits.find((t) => t.name.toLowerCase() === activeTraitName.toLowerCase()) ?? null)
    : null;

  const nextUnparsedTrait = activeTrait
    ? (guidedTraits.find(
        (t) =>
          t.name.toLowerCase() !== activeTrait.name.toLowerCase() && !isTraitEnriched(t),
      ) ?? null)
    : null;

  const handleApplyTrait = (updated: SpeciesTraitDetail, advanceToNext: boolean) => {
    const idx = draft.traitDetails.findIndex(
      (t) => t.id === updated.id || t.name.toLowerCase() === updated.name.toLowerCase(),
    );
    const nextDetails =
      idx >= 0
        ? draft.traitDetails.map((t, i) => (i === idx ? updated : t))
        : [...draft.traitDetails, updated];

    const existingNames = draft.traitsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const hasName = existingNames.some(
      (n) => n.toLowerCase() === updated.name.toLowerCase(),
    );
    const nextTraitsText = hasName
      ? draft.traitsText
      : [...existingNames, updated.name].join(', ');

    onChange({
      ...draft,
      traitsText: nextTraitsText,
      traitDetails: nextDetails,
    });

    if (advanceToNext && nextUnparsedTrait) {
      setActiveTraitName(nextUnparsedTrait.name);
    } else {
      setActiveTraitName(null);
    }
  };

  const handleSyncSavedTraits = () => {
    if (savedTraits.length === 0) return;
    const hydratedExisting = hydrateTraitDetailsFromSaved(draft.traitDetails, savedTraits);
    const existingKeys = new Set(hydratedExisting.map((t) => t.name.trim().toLowerCase()));
    const hydratedFromText = guidedTraits
      .filter((t) => !existingKeys.has(t.name.trim().toLowerCase()))
      .map((t) => hydrateTraitDetailsFromSaved([t], savedTraits)[0])
      .filter(isTraitEnriched);
    if (hydratedFromText.length === 0 && hydratedExisting === draft.traitDetails) return;
    onChange({
      ...draft,
      traitDetails: [...hydratedExisting, ...hydratedFromText],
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
      <label className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Traits (comma-separated)</span>
        <input
          aria-label="Workshop species traits"
          placeholder="e.g. Fey Ancestry, Keen Senses, Trance"
          className="tc-homebrew__input"
          value={draft.traitsText}
          onChange={(e) => onChange({ ...draft, traitsText: e.target.value })}
        />
      </label>
      {guidedTraits.length > 0 && (
        <div className="tc-homebrew__stack" style={{ gap: 4 }}>
          <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
            <span className="tc-homebrew__label">
              Guided Trait Enrichment ({guidedTraits.filter(isTraitEnriched).length}/
              {guidedTraits.length})
            </span>
            {savedTraits.length > 0 && (
              <Button size="sm" variant="ghost" onClick={handleSyncSavedTraits}>
                <RefreshCw size={13} aria-hidden="true" />
                <span>Sync Saved Traits</span>
              </Button>
            )}
          </div>
          <div className="tc-homebrew__pills">
            {guidedTraits.map((trait) => {
              const enriched = isTraitEnriched(trait);
              return (
                <Button
                  key={trait.id}
                  size="sm"
                  variant={enriched ? 'secondary' : 'ghost'}
                  aria-label={`Enrich trait ${trait.name}`}
                  onClick={() => setActiveTraitName(trait.name)}
                >
                  {enriched ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    <Sparkles size={13} aria-hidden="true" />
                  )}
                  <span>{trait.name}</span>
                </Button>
              );
            })}
          </div>
        </div>
      )}
      <SpeciesTraitEditor
        traits={draft.traitDetails}
        savedTraits={savedTraits}
        onChange={(traitDetails) => {
          const existingNames = draft.traitsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const addedNames = traitDetails
            .map((t) => t.name.trim())
            .filter(
              (n) => n && !existingNames.some((e) => e.toLowerCase() === n.toLowerCase()),
            );
          const nextTraitsText =
            addedNames.length > 0
              ? [...existingNames, ...addedNames].join(', ')
              : draft.traitsText;
          onChange({ ...draft, traitsText: nextTraitsText, traitDetails });
        }}
        onParseMarkdown={(trait) => setActiveTraitName(trait.name)}
      />
      <TraitMarkdownModal
        open={Boolean(activeTrait)}
        trait={activeTrait}
        hasNextUnparsed={Boolean(nextUnparsedTrait)}
        onClose={() => setActiveTraitName(null)}
        onApplyTrait={handleApplyTrait}
        onImportShorthand={onImportShorthand}
      />
    </div>
  );
}
