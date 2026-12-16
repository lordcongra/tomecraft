import { Badge, Card, DetailsDisclosure } from '@/components/ui';
import type { Character, SpeciesTraitDetail } from '@/types';
import type { CatalogClass, CatalogSpecies, CatalogSubclass } from '@/utils/catalogResolver';

function isInformationalTrait(trait: SpeciesTraitDetail): boolean {
  const hasSubAction = (trait.subTraits ?? []).some((s) => Boolean(s.actionEconomy));
  return (
    trait.modifiers.length === 0 &&
    !trait.actionEconomy &&
    !hasSubAction &&
    (trait.spellGrants?.length ?? 0) === 0 &&
    (trait.grantedSpells?.length ?? 0) === 0 &&
    (trait.choices?.length ?? 0) === 0 &&
    !trait.resource &&
    !trait.senses &&
    !trait.speeds &&
    !trait.creatureTypeOverride
  );
}

export interface PlayTraitsCardProps {
  character: Character;
  matchedSpecies: CatalogSpecies | null;
  classCatalog: CatalogClass[];
  subclassCatalog: CatalogSubclass[];
}

export function PlayTraitsCard({
  character,
  matchedSpecies,
  classCatalog,
  subclassCatalog,
}: PlayTraitsCardProps) {
  return (
    <Card title="Species & Class Traits">
      <div className="tc-weapon-list">
        {matchedSpecies && (() => {
          const traitDetails = matchedSpecies.traitDetails ?? [];
          const detailNames = new Set(
            traitDetails.map((t) => t.name.trim().toLowerCase()),
          );
          const fallbackTraits = matchedSpecies.traits.filter(
            (name) => !detailNames.has(name.trim().toLowerCase()),
          );
          return (
            <DetailsDisclosure
              label={matchedSpecies.name}
              summary={`${matchedSpecies.size} • ${matchedSpecies.speed} ft.`}
              badge={<Badge>Species</Badge>}
            >
              <p>{matchedSpecies.description}</p>
              {traitDetails.map((trait) => {
                const passive = isInformationalTrait(trait);
                return (
                  <DetailsDisclosure
                    key={trait.id}
                    label={trait.name}
                    summary={passive ? 'Passive' : trait.actionEconomy}
                    badge={<Badge>{trait.category}</Badge>}
                  >
                    {trait.description && <p>{trait.description}</p>}
                    {trait.subTraits?.map((sub) => (
                      <DetailsDisclosure
                        key={sub.id}
                        label={sub.name}
                        badge={sub.actionEconomy ? <Badge>{sub.actionEconomy}</Badge> : undefined}
                        defaultOpen
                      >
                        <p>{sub.description}</p>
                      </DetailsDisclosure>
                    ))}
                  </DetailsDisclosure>
                );
              })}
              {fallbackTraits.map((traitName) => (
                <DetailsDisclosure
                  key={`fallback-${traitName}`}
                  label={traitName}
                  summary="Info"
                  badge={<Badge>Trait</Badge>}
                >
                  <p>No additional rules text provided.</p>
                </DetailsDisclosure>
              ))}
            </DetailsDisclosure>
          );
        })()}

        {character.classes.map((cls) => {
          const matchedClass = classCatalog.find((c) => c.id === cls.classId) ?? null;
          const matchedSub =
            subclassCatalog.find(
              (s) => s.parentClassId === cls.classId && s.id === cls.subclassId,
            ) ?? null;
          const unlockedFeatures =
            matchedClass?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? [];
          return (
            <DetailsDisclosure
              key={cls.classId}
              label={`${cls.className} ${cls.level}`}
              summary={cls.subclassName}
              badge={<Badge tone="primary">d{cls.hitDie}</Badge>}
            >
              {unlockedFeatures.map((feat) => (
                <DetailsDisclosure
                  key={`${feat.level}-${feat.name}`}
                  label={feat.name}
                  badge={<Badge>Lv {feat.level}</Badge>}
                >
                  <p>{feat.description}</p>
                </DetailsDisclosure>
              ))}
              {matchedSub && (
                <DetailsDisclosure label={matchedSub.name} badge={<Badge tone="primary">Subclass</Badge>}>
                  <p>{matchedSub.description}</p>
                </DetailsDisclosure>
              )}
            </DetailsDisclosure>
          );
        })}
      </div>
    </Card>
  );
}
