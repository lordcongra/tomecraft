import { SlidersHorizontal } from 'lucide-react';
import { Badge, Button, DetailsDisclosure, NumberSpinner } from '@/components/ui';
import { getSpeciesTraitRank, setSpeciesTraitRank } from '@/features/build/buildUtils';
import type { Character } from '@/types';
import type { CatalogSpecies } from '@/utils/catalogResolver';

export interface SpeciesTraitListProps {
  character: Character;
  species: CatalogSpecies;
  onUpdateCharacter: (next: Character) => void;
  onConfigureGrant?: (sourceKey: string) => void;
}

export function SpeciesTraitList({
  character,
  species,
  onUpdateCharacter,
  onConfigureGrant,
}: SpeciesTraitListProps) {
  if (!species.traitDetails || species.traitDetails.length === 0) {
    if (species.traits.length === 0) return null;
    return (
      <ul className="tc-build__detail-list">
        {species.traits.map((trait) => (
          <li key={trait}>{trait}</li>
        ))}
      </ul>
    );
  }

  return (
    <>
      {species.traitDetails.map((trait) => {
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
        const traitSourceKey = `species:${species.id}:${trait.id}`;
        const isConfigured = (character.resolvedChoices?.[traitSourceKey]?.length ?? 0) > 0;

        return (
          <DetailsDisclosure
            key={trait.id}
            label={trait.name}
            badge={
              <div className="tc-build__row-info">
                <Badge>{trait.category}</Badge>
                {isRepeatable && (
                  <Badge tone={traitRank > 1 ? 'primary' : 'default'}>Rank {traitRank}</Badge>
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
                    onUpdateCharacter(setSpeciesTraitRank(character, species, trait.id, nextRank))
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
                          {isUnlocked
                            ? `Rank ${requiredRank} Active`
                            : `Locked (Rank ${requiredRank})`}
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
      })}
    </>
  );
}
