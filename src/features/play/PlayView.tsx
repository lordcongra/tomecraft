import { useMemo, useState } from 'react';
import { Dices, Info, Pin } from 'lucide-react';
import { Badge, Button, Card, DetailsDisclosure, StatChip } from '@/components/ui';
import { ConcentrationPrompt } from '@/features/inspector/ConcentrationPrompt';
import { StatBreakdownModal } from '@/features/inspector/StatBreakdownModal';
import { ConditionalToggles } from '@/features/play/ConditionalToggles';
import { ResourceTracker } from '@/features/play/ResourceTracker';
import { VitalsBar } from '@/features/play/VitalsBar';
import { WeaponRow } from '@/features/play/WeaponRow';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useDiceStore } from '@/store/useDiceStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import { useUiStore } from '@/store/useUiStore';
import {
  resolveClassCatalog,
  resolveSpeciesCatalog,
  resolveSubclassCatalog,
} from '@/utils/catalogResolver';
import { ABILITY_KEYS, resolveCharacterStats, SKILL_ABILITY_MAP } from '@/utils/statResolver';
import '@/features/play/play.css';

type EconomyTab = 'action' | 'bonus-action' | 'reaction' | 'passive';

const ECONOMY_TABS: ReadonlyArray<{ id: EconomyTab; label: string }> = [
  { id: 'action', label: 'Action' },
  { id: 'bonus-action', label: 'Bonus Action' },
  { id: 'reaction', label: 'Reaction' },
  { id: 'passive', label: 'Passive & Skills' },
];

const EMPTY_PINS: string[] = [];

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function PlayView() {
  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const pinnedMap = useCharacterStore((s) => s.pinnedActions);
  const inspectedTarget = useUiStore((s) => s.inspectedTarget);
  const inspectStat = useUiStore((s) => s.inspectStat);
  const roll = useDiceStore((s) => s.roll);
  const packs = useHomebrewStore((s) => s.packs);

  const [economyTab, setEconomyTab] = useState<EconomyTab>('action');

  const character = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );

  const speciesCatalog = useMemo(() => resolveSpeciesCatalog(packs), [packs]);
  const classCatalog = useMemo(() => resolveClassCatalog(packs), [packs]);
  const subclassCatalog = useMemo(() => resolveSubclassCatalog(packs), [packs]);

  const matchedSpecies = useMemo(
    () =>
      character
        ? (speciesCatalog.find((s) => s.name.toLowerCase() === character.species.trim().toLowerCase()) ?? null)
        : null,
    [speciesCatalog, character],
  );

  const stats = useMemo(
    () => (character ? resolveCharacterStats(character) : null),
    [character],
  );

  if (!character || !stats) {
    return (
      <Card title="No Active Character">
        <p>Select or create a character to begin active play.</p>
      </Card>
    );
  }

  const pinnedIds = pinnedMap[character.id] ?? EMPTY_PINS;
  const weapons = character.inventory.filter((item) => item.kind === 'weapon');
  const equippedWeapons = weapons.filter((item) => item.equipped);
  const globalAttackBonus = stats.breakdowns.attackBonus?.total ?? 0;
  const globalDamageBonus = stats.breakdowns.damageBonus?.total ?? 0;
  const weaponAttackBonus = stats.abilities.str.modifier + stats.proficiencyBonus + globalAttackBonus;
  const weaponDamageBonus = stats.abilities.str.modifier + globalDamageBonus;

  const classSummary = character.classes
    .map((cls) => `${cls.className} ${cls.level}${cls.subclassName ? ` (${cls.subclassName})` : ''}`)
    .join(' / ');

  const pinnedWeapons = weapons.filter((w) => pinnedIds.includes(`weapon:${w.id}`));

  const activeBreakdown = inspectedTarget ? (stats.breakdowns[inspectedTarget] ?? null) : null;

  return (
    <div className="tc-play">
      <header className="tc-play-header">
        <div className="tc-play-identity">
          <h2 className="tc-play-identity__name">{character.name}</h2>
          <p className="tc-play-identity__sub">
            Level {stats.totalLevel} {character.species} {classSummary} — {character.background}
          </p>
        </div>

        <div className="tc-play-chips">
          <StatChip
            label="AC"
            value={stats.ac}
            onInspect={() => inspectStat('ac')}
          />
          <StatChip
            label="Initiative"
            value={formatSigned(stats.initiative)}
            onInspect={() => inspectStat('initiative')}
          />
          <StatChip
            label="Speed"
            value={`${stats.speed.walk} ft`}
            onInspect={() => inspectStat('speed.walk')}
          />
          <StatChip
            label="Proficiency"
            value={formatSigned(stats.proficiencyBonus)}
            onInspect={() => inspectStat('proficiencyBonus')}
          />
          <StatChip
            label="Spell DC"
            value={stats.spellSaveDc}
            onInspect={() => inspectStat('spellSaveDc')}
          />
        </div>
      </header>

      {pinnedWeapons.length > 0 && (
        <section className="tc-pinned-bar" aria-label="Pinned Quick-Bar">
          <span className="tc-pinned-bar__label">
            <Pin size={13} aria-hidden="true" />
            <span>Quick-Bar</span>
          </span>
          {pinnedWeapons.map((weapon) => (
            <Button
              key={weapon.id}
              size="sm"
              variant="primary"
              onClick={() =>
                roll(
                  `1d20${weaponAttackBonus >= 0 ? '+' : ''}${weaponAttackBonus}`,
                  `${weapon.name} Attack`,
                )
              }
            >
              <Dices size={13} aria-hidden="true" />
              <span>
                {weapon.name} ({formatSigned(weaponAttackBonus)})
              </span>
            </Button>
          ))}
        </section>
      )}

      <VitalsBar
        hpCurrent={character.hp.current}
        hpMax={stats.maxHp}
        hpTemp={character.hp.temp}
        exhaustion={character.exhaustion}
        conditions={character.conditions}
        heroicInspiration={character.heroicInspiration}
      />

      <ConditionalToggles
        conditions={character.conditions}
        concentratingOn={character.concentratingOn}
        inventory={character.inventory}
      />

      <div className="tc-economy-tabs" role="tablist" aria-label="Action economy">
        {ECONOMY_TABS.map((tab) => (
          <Button
            key={tab.id}
            size="sm"
            variant={economyTab === tab.id ? 'primary' : 'default'}
            role="tab"
            aria-selected={economyTab === tab.id}
            onClick={() => setEconomyTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {economyTab === 'action' && (
        <div className="tc-play-grid">
          <Card title="Weapons & Attacks">
            <div className="tc-weapon-list">
              {(equippedWeapons.length > 0 ? equippedWeapons : weapons).map((weapon) => (
                <WeaponRow
                  key={weapon.id}
                  weapon={weapon}
                  attackBonus={weaponAttackBonus}
                  damageBonus={weaponDamageBonus}
                  isPinned={pinnedIds.includes(`weapon:${weapon.id}`)}
                  hasMasteryUnlocked={
                    weapon.weaponMastery
                      ? character.weaponMasteries.includes(weapon.weaponMastery)
                      : false
                  }
                />
              ))}
              {weapons.length === 0 && (
                <p className="tc-play-identity__sub">No weapons in inventory.</p>
              )}
            </div>
          </Card>

          <ResourceTracker resources={character.resources} spellSlots={character.spellSlots} />
        </div>
      )}

      {(economyTab === 'bonus-action' || economyTab === 'reaction') && (
        <Card title={economyTab === 'bonus-action' ? 'Bonus Actions' : 'Reactions'}>
          <div className="tc-weapon-list">
            {character.spells
              .filter((spell) => spell.prepared && spell.castingTime === economyTab)
              .map((spell) => (
                <div key={spell.id} className="tc-weapon-list">
                  <div className="tc-resource-row">
                    <div className="tc-resource-row__info">
                      <span className="tc-resource-row__name">{spell.name}</span>
                      <span className="tc-play-identity__sub">{spell.range} — {spell.duration}</span>
                    </div>
                    <Badge tone="primary">Level {spell.level}</Badge>
                  </div>
                  <DetailsDisclosure label="Details" summary={`${spell.school} • ${spell.range}`}>
                    <p>{spell.description}</p>
                    {spell.higherLevels && (
                      <p className="tc-play-identity__sub">
                        <strong>At Higher Levels:</strong> {spell.higherLevels}
                      </p>
                    )}
                  </DetailsDisclosure>
                </div>
              ))}
            {character.spells.filter((s) => s.prepared && s.castingTime === economyTab).length === 0 && (
              <p className="tc-play-identity__sub">
                No prepared {economyTab === 'bonus-action' ? 'bonus action' : 'reaction'} spells.
              </p>
            )}
          </div>
        </Card>
      )}

      {economyTab === 'passive' && (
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
        </div>
      )}

      <StatBreakdownModal
        open={Boolean(activeBreakdown)}
        breakdown={activeBreakdown}
        onClose={() => inspectStat(null)}
      />

      <ConcentrationPrompt
        spellName={character.concentratingOn}
        conSaveBonus={stats.saves.con}
      />
    </div>
  );
}
