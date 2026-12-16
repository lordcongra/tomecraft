import { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Badge, Button, Card, DetailsDisclosure, NumberSpinner } from '@/components/ui';
import {
  CUSTOM_OPTION_VALUE,
  applyBackgroundToCharacter,
  applyCustomSpeciesToCharacter,
  applySpeciesToCharacter,
  getSpeciesTraitRank,
  setSpeciesTraitRank,
  splitCatalogBySource,
} from '@/features/build/buildUtils';
import type { Character } from '@/types';
import type { BackgroundAsiChoice } from '@/utils/adapter2014';
import type { CatalogBackground, CatalogFeat, CatalogSpecies } from '@/utils/catalogResolver';

const DEFAULT_PRIMARY_COLOR = '#d4a359';
const DEFAULT_SECONDARY_COLOR = '#7c6ba8';

export interface IdentitySectionProps {
  character: Character;
  speciesCatalog: readonly CatalogSpecies[];
  backgroundCatalog: readonly CatalogBackground[];
  featCatalog: readonly CatalogFeat[];
  onUpdateCharacter: (next: Character) => void;
  onBackgroundAsiApplied?: (choice: BackgroundAsiChoice) => void;
  onConfigureGrant?: (sourceKey: string) => void;
}

export function IdentitySection({
  character,
  speciesCatalog,
  backgroundCatalog,
  featCatalog,
  onUpdateCharacter,
  onBackgroundAsiApplied,
  onConfigureGrant,
}: IdentitySectionProps) {
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [backgroundQuery, setBackgroundQuery] = useState('');
  const [forceCustomSpecies, setForceCustomSpecies] = useState(false);
  const [forceCustomBackground, setForceCustomBackground] = useState(false);

  const matchedSpecies = useMemo(
    () => speciesCatalog.find((s) => s.name.toLowerCase() === character.species.trim().toLowerCase()) ?? null,
    [speciesCatalog, character.species],
  );

  const matchedBackground = useMemo(
    () => backgroundCatalog.find((b) => b.name.toLowerCase() === character.background.trim().toLowerCase()) ?? null,
    [backgroundCatalog, character.background],
  );

  const isCustomSpecies = forceCustomSpecies || (!matchedSpecies && character.species.trim().length > 0);
  const isCustomBackground = forceCustomBackground || (!matchedBackground && character.background.trim().length > 0);

  const filteredSpecies = useMemo(() => {
    const q = speciesQuery.trim().toLowerCase();
    const list = q ? speciesCatalog.filter((s) => s.name.toLowerCase().includes(q)) : speciesCatalog;
    return splitCatalogBySource(list);
  }, [speciesCatalog, speciesQuery]);

  const filteredBackgrounds = useMemo(() => {
    const q = backgroundQuery.trim().toLowerCase();
    const list = q ? backgroundCatalog.filter((b) => b.name.toLowerCase().includes(q)) : backgroundCatalog;
    return splitCatalogBySource(list);
  }, [backgroundCatalog, backgroundQuery]);

  const handleSpeciesSelect = (value: string) => {
    if (value === '') {
      setForceCustomSpecies(false);
      onUpdateCharacter(applyCustomSpeciesToCharacter(character, ''));
      return;
    }
    if (value === CUSTOM_OPTION_VALUE) {
      setForceCustomSpecies(true);
      onUpdateCharacter(applyCustomSpeciesToCharacter(character, character.species));
      return;
    }
    const found = speciesCatalog.find((s) => s.id === value);
    if (!found) return;
    setForceCustomSpecies(false);
    onUpdateCharacter(applySpeciesToCharacter(character, found));
  };

  const handleBackgroundSelect = (value: string) => {
    if (value === '') {
      setForceCustomBackground(false);
      onUpdateCharacter({ ...character, background: '' });
      return;
    }
    if (value === CUSTOM_OPTION_VALUE) {
      setForceCustomBackground(true);
      return;
    }
    const found = backgroundCatalog.find((b) => b.id === value);
    if (!found) return;
    setForceCustomBackground(false);
    const result = applyBackgroundToCharacter(character, found, featCatalog);
    onUpdateCharacter(result.character);
    if (result.asiChoice && onBackgroundAsiApplied) {
      onBackgroundAsiApplied(result.asiChoice);
    }
  };

  return (
    <Card title="Identity & Vitals">
      <div className="tc-build__field-grid">
        <label className="tc-build__field">
          <span className="tc-build__label">Name</span>
          <input
            className="tc-build__input"
            value={character.name}
            onChange={(e) => onUpdateCharacter({ ...character, name: e.target.value })}
          />
        </label>

        <div className="tc-build__field">
          <span className="tc-build__label">Base Max HP</span>
          <NumberSpinner
            min={1}
            value={character.hp.max}
            ariaLabel="Base Max HP"
            onChange={(max) =>
              onUpdateCharacter({
                ...character,
                hp: { ...character.hp, max, current: Math.min(character.hp.current, max) },
              })
            }
          />
        </div>

        <div className="tc-build__field">
          <span className="tc-build__label">Species</span>
          <input
            type="search"
            aria-label="Filter species"
            placeholder="Filter species..."
            className="tc-build__input tc-build__input--compact"
            value={speciesQuery}
            onChange={(e) => setSpeciesQuery(e.target.value)}
          />
          <select
            aria-label="Species"
            className="tc-build__select"
            value={isCustomSpecies ? CUSTOM_OPTION_VALUE : (matchedSpecies?.id ?? '')}
            onChange={(e) => handleSpeciesSelect(e.target.value)}
          >
            <option value="">Select Species...</option>
            <optgroup label="PHB 2024">
              {filteredSpecies.srd.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.speed} ft.)
                </option>
              ))}
            </optgroup>
            {filteredSpecies.homebrew.length > 0 && (
              <optgroup label="Homebrew">
                {filteredSpecies.homebrew.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.speed} ft.)
                  </option>
                ))}
              </optgroup>
            )}
            <option value={CUSTOM_OPTION_VALUE}>Custom Species...</option>
          </select>
          {isCustomSpecies && (
            <input
              aria-label="Custom species name"
              placeholder="Enter custom species"
              className="tc-build__input"
              value={character.species}
              onChange={(e) => onUpdateCharacter(applyCustomSpeciesToCharacter(character, e.target.value))}
            />
          )}
          {matchedSpecies && (
            <>
              <div className="tc-build__summary">
                <Badge tone="neutral">{matchedSpecies.size}</Badge>
                <Badge tone="primary">{matchedSpecies.speed} ft.</Badge>
                {matchedSpecies.darkvision && <Badge tone="neutral">DV {matchedSpecies.darkvision} ft.</Badge>}
              </div>
              <DetailsDisclosure label="Details" summary={matchedSpecies.name}>
                <p className="tc-build__detail-text">{matchedSpecies.description}</p>
                <div className="tc-build__detail-meta">
                  <Badge>Type: {matchedSpecies.creatureType ?? 'Humanoid'}</Badge>
                  <Badge>Size: {matchedSpecies.size}</Badge>
                  <Badge>Speed: {matchedSpecies.speed} ft.</Badge>
                  <Badge>
                    Darkvision: {matchedSpecies.darkvision ? `${matchedSpecies.darkvision} ft.` : 'None'}
                  </Badge>
                </div>
                {matchedSpecies.traitDetails && matchedSpecies.traitDetails.length > 0 ? (
                  matchedSpecies.traitDetails.map((trait) => {
                    const traitRank = getSpeciesTraitRank(character, trait.id);
                    const isRepeatable =
                      Boolean(trait.repeatable) ||
                      (trait.subTraits ?? []).some((sub) => (sub.unlockAtRank ?? 1) > 1);
                    const hasUnlockedSubGrants = (trait.subTraits ?? []).some(
                      (sub) =>
                        traitRank >= (sub.unlockAtRank ?? 1) &&
                        ((sub.spellGrants?.length ?? 0) > 0 || (sub.choices?.length ?? 0) > 0),
                    );
                    const hasGrants =
                      (trait.spellGrants?.length ?? 0) > 0 ||
                      (trait.choices?.length ?? 0) > 0 ||
                      hasUnlockedSubGrants;
                    const traitSourceKey = `species:${matchedSpecies.id}:${trait.id}`;
                    const isConfigured = (character.resolvedChoices?.[traitSourceKey]?.length ?? 0) > 0;
                    return (
                    <DetailsDisclosure
                      key={trait.id}
                      label={trait.name}
                      badge={
                        <div className="tc-build__row-info">
                          <Badge>{trait.category}</Badge>
                          {isRepeatable && (
                            <Badge tone={traitRank > 1 ? 'primary' : 'default'}>
                              Rank {traitRank}
                            </Badge>
                          )}
                          {hasGrants && (
                            <Badge tone={isConfigured ? 'success' : 'warning'}>
                              {isConfigured ? 'Configured' : 'Pending'}
                            </Badge>
                          )}
                        </div>
                      }
                    >
                      <p className="tc-build__detail-text">{trait.description}</p>
                      {isRepeatable && (
                        <div className="tc-build__row-info" style={{ marginTop: 6 }}>
                          <span className="tc-build__label">Times Taken</span>
                          <NumberSpinner
                            compact
                            min={1}
                            max={5}
                            value={traitRank}
                            ariaLabel={`${trait.name} rank`}
                            onChange={(nextRank) =>
                              onUpdateCharacter(
                                setSpeciesTraitRank(character, matchedSpecies, trait.id, nextRank),
                              )
                            }
                          />
                        </div>
                      )}
                      {(trait.actionEconomy || (trait.grantedSpells && trait.grantedSpells.length > 0)) && (
                        <div className="tc-build__detail-meta">
                          {trait.actionEconomy && <Badge tone="primary">{trait.actionEconomy}</Badge>}
                          {trait.grantedSpells?.map((sp) => (
                            <Badge key={sp}>{sp}</Badge>
                          ))}
                        </div>
                      )}
                      {hasGrants && onConfigureGrant && (
                        <div className="tc-build__actions" style={{ marginTop: 6 }}>
                          <Button
                            size="sm"
                            variant={isConfigured ? 'ghost' : 'secondary'}
                            onClick={() => onConfigureGrant(traitSourceKey)}
                          >
                            <SlidersHorizontal size={14} aria-hidden="true" />
                            <span>Configure Choices</span>
                          </Button>
                        </div>
                      )}
                      {trait.subTraits?.map((sub) => {
                        const requiredRank = sub.unlockAtRank ?? 1;
                        const isUnlocked = traitRank >= requiredRank;
                        return (
                        <DetailsDisclosure
                          key={sub.id}
                          label={sub.name}
                          badge={
                            <div className="tc-build__row-info">
                              {requiredRank > 1 && (
                                <Badge tone={isUnlocked ? 'success' : 'default'}>
                                  {isUnlocked ? `Rank ${requiredRank} Active` : `Locked (Rank ${requiredRank})`}
                                </Badge>
                              )}
                              {sub.actionEconomy && <Badge tone="primary">{sub.actionEconomy}</Badge>}
                            </div>
                          }
                        >
                          <p className="tc-build__detail-text">{sub.description}</p>
                        </DetailsDisclosure>
                        );
                      })}
                    </DetailsDisclosure>
                    );
                  })
                ) : (
                  matchedSpecies.traits.length > 0 && (
                    <ul className="tc-build__detail-list">
                      {matchedSpecies.traits.map((trait) => (
                        <li key={trait}>{trait}</li>
                      ))}
                    </ul>
                  )
                )}
              </DetailsDisclosure>
            </>
          )}
        </div>

        <div className="tc-build__field">
          <span className="tc-build__label">Background</span>
          <input
            type="search"
            aria-label="Filter backgrounds"
            placeholder="Filter backgrounds..."
            className="tc-build__input tc-build__input--compact"
            value={backgroundQuery}
            onChange={(e) => setBackgroundQuery(e.target.value)}
          />
          <select
            aria-label="Background"
            className="tc-build__select"
            value={isCustomBackground ? CUSTOM_OPTION_VALUE : (matchedBackground?.id ?? '')}
            onChange={(e) => handleBackgroundSelect(e.target.value)}
          >
            <option value="">Select Background...</option>
            <optgroup label="PHB 2024">
              {filteredBackgrounds.srd.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.originFeatName})
                </option>
              ))}
            </optgroup>
            {filteredBackgrounds.homebrew.length > 0 && (
              <optgroup label="Homebrew">
                {filteredBackgrounds.homebrew.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.originFeatName})
                  </option>
                ))}
              </optgroup>
            )}
            <option value={CUSTOM_OPTION_VALUE}>Custom Background...</option>
          </select>
          {isCustomBackground && (
            <input
              aria-label="Custom background name"
              placeholder="Enter custom background"
              className="tc-build__input"
              value={character.background}
              onChange={(e) => onUpdateCharacter({ ...character, background: e.target.value })}
            />
          )}
          {matchedBackground && (
            <>
              <p className="tc-build__hint">
                Origin Feat: <strong>{matchedBackground.originFeatName}</strong> • ASIs:{' '}
                {matchedBackground.abilityOptions.map((a) => a.toUpperCase()).join('/')}
              </p>
              <DetailsDisclosure label="Details" summary={matchedBackground.name}>
                <p className="tc-build__detail-text">{matchedBackground.description}</p>
                <div className="tc-build__detail-meta">
                  <Badge tone="primary">Origin Feat: {matchedBackground.originFeatName}</Badge>
                  <Badge>Skills: {matchedBackground.skillProficiencies.join(', ') || 'None'}</Badge>
                  <Badge>Tool: {matchedBackground.toolProficiency ?? 'None'}</Badge>
                </div>
              </DetailsDisclosure>
            </>
          )}
        </div>
      </div>

      <div className="tc-build__theme-row">
        <label className="tc-build__color-field">
          <span className="tc-build__label">Primary Color</span>
          <input
            type="color"
            aria-label="Primary Color"
            className="tc-build__color-input"
            value={character.theme?.primary ?? DEFAULT_PRIMARY_COLOR}
            onChange={(e) =>
              onUpdateCharacter({
                ...character,
                theme: { ...character.theme, primary: e.target.value },
              })
            }
          />
        </label>

        <label className="tc-build__color-field">
          <span className="tc-build__label">Secondary Color</span>
          <input
            type="color"
            aria-label="Secondary Color"
            className="tc-build__color-input"
            value={character.theme?.secondary ?? DEFAULT_SECONDARY_COLOR}
            onChange={(e) =>
              onUpdateCharacter({
                ...character,
                theme: { ...character.theme, secondary: e.target.value },
              })
            }
          />
        </label>

        <Button
          size="sm"
          variant="ghost"
          disabled={!character.theme?.primary && !character.theme?.secondary}
          onClick={() => onUpdateCharacter({ ...character, theme: undefined })}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset Theme</span>
        </Button>
      </div>
    </Card>
  );
}
