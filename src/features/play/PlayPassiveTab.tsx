import { Info } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { PlayTraitsCard } from '@/features/play/PlayTraitsCard';
import { useDiceStore } from '@/store/useDiceStore';
import { useUiStore } from '@/store/useUiStore';
import type { Character } from '@/types';
import type { CatalogClass, CatalogSpecies, CatalogSubclass } from '@/utils/catalogResolver';
import { ABILITY_KEYS, type ResolvedCharacterStats, SKILL_ABILITY_MAP } from '@/utils/statResolver';

export interface PlayPassiveTabProps {
  character: Character;
  stats: ResolvedCharacterStats;
  matchedSpecies: CatalogSpecies | null;
  classCatalog: CatalogClass[];
  subclassCatalog: CatalogSubclass[];
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function PlayPassiveTab({
  character,
  stats,
  matchedSpecies,
  classCatalog,
  subclassCatalog,
}: PlayPassiveTabProps) {
  const roll = useDiceStore((s) => s.roll);
  const inspectStat = useUiStore((s) => s.inspectStat);

  return (
    <div className="tc-play-grid">
      <Card title="Saving Throws">
        <div className="tc-passive-grid">
          {ABILITY_KEYS.map((key) => {
            const mod = stats.saves[key];
            return (
              <div key={key} className="tc-passive-row">
                <span className="tc-passive-row__name">{key.toUpperCase()} Save</span>
                <div className="tc-passive-row__actions">
                  <Button
                    size="sm"
                    onClick={() => roll(`1d20${mod >= 0 ? '+' : ''}${mod}`, `${key.toUpperCase()} Save`)}
                  >
                    {formatSigned(mod)}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => inspectStat(`save.${key}`)}
                    aria-label={`Inspect ${key.toUpperCase()} save`}
                  >
                    <Info size={13} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Skills">
        <div className="tc-passive-grid">
          {Object.keys(SKILL_ABILITY_MAP).map((skill) => {
            const mod = stats.skills[skill] ?? 0;
            const label = skill
              .split('-')
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' ');
            return (
              <div key={skill} className="tc-passive-row">
                <span className="tc-passive-row__name">{label}</span>
                <div className="tc-passive-row__actions">
                  <Button
                    size="sm"
                    onClick={() => roll(`1d20${mod >= 0 ? '+' : ''}${mod}`, `${label} Check`)}
                  >
                    {formatSigned(mod)}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => inspectStat(`skill.${skill}`)}
                    aria-label={`Inspect ${label} skill`}
                  >
                    <Info size={13} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <PlayTraitsCard
        character={character}
        matchedSpecies={matchedSpecies}
        classCatalog={classCatalog}
        subclassCatalog={subclassCatalog}
      />
    </div>
  );
}
