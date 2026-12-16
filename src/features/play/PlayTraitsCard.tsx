import { Badge, Card, DetailsDisclosure } from '@/components/ui';
import type { Character } from '@/types';
import type { CatalogClass, CatalogSpecies, CatalogSubclass } from '@/utils/catalogResolver';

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
        {matchedSpecies && (
          <DetailsDisclosure
            label={matchedSpecies.name}
            summary={`${matchedSpecies.size} • ${matchedSpecies.speed} ft.`}
            badge={<Badge>Species</Badge>}
          >
            <p>{matchedSpecies.description}</p>
            {matchedSpecies.traitDetails?.map((trait) => (
              <DetailsDisclosure
                key={trait.id}
                label={trait.name}
                badge={<Badge>{trait.category}</Badge>}
              >
                <p>{trait.description}</p>
                {trait.subTraits?.map((sub) => (
                  <DetailsDisclosure key={sub.id} label={sub.name}>
                    <p>{sub.description}</p>
                  </DetailsDisclosure>
                ))}
              </DetailsDisclosure>
            ))}
          </DetailsDisclosure>
        )}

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
