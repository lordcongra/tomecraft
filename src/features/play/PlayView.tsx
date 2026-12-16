import { useMemo, useState } from 'react';
import { Dices, Pin, Printer } from 'lucide-react';
import { Badge, Button, Card, DetailsDisclosure, StatChip } from '@/components/ui';
import { ConcentrationPrompt } from '@/features/inspector/ConcentrationPrompt';
import { StatBreakdownModal } from '@/features/inspector/StatBreakdownModal';
import { ActionTraitRow } from '@/features/play/ActionTraitRow';
import { CharacterPrintModal } from '@/features/play/CharacterPrintModal';
import { ConditionalToggles } from '@/features/play/ConditionalToggles';
import { resolvePlayEconomyActions } from '@/features/play/playActionUtils';
import { PlayPassiveTab } from '@/features/play/PlayPassiveTab';
import { ResourceTracker } from '@/features/play/ResourceTracker';
import { RestModal } from '@/features/play/RestModal';
import { VitalsBar } from '@/features/play/VitalsBar';
import { WeaponRow } from '@/features/play/WeaponRow';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useDiceStore } from '@/store/useDiceStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import { useUiStore } from '@/store/useUiStore';
import type { RestType } from '@/types';
import {
  resolveClassCatalog,
  resolveFeatCatalog,
  resolveSpeciesCatalog,
  resolveSubclassCatalog,
} from '@/utils/catalogResolver';
import { resolveCharacterStats } from '@/utils/statResolver';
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
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [restModalType, setRestModalType] = useState<RestType | null>(null);

  const character = useMemo(
    () => characters.find((c) => c.id === activeCharacterId) ?? null,
    [characters, activeCharacterId],
  );

  const speciesCatalog = useMemo(() => resolveSpeciesCatalog(packs), [packs]);
  const classCatalog = useMemo(() => resolveClassCatalog(packs), [packs]);
  const subclassCatalog = useMemo(() => resolveSubclassCatalog(packs), [packs]);
  const featCatalog = useMemo(() => resolveFeatCatalog(packs), [packs]);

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

  const economyActions = useMemo(
    () =>
      character && stats
        ? resolvePlayEconomyActions(
            character,
            stats,
            matchedSpecies,
            classCatalog,
            subclassCatalog,
            featCatalog,
          )
        : [],
    [character, stats, matchedSpecies, classCatalog, subclassCatalog, featCatalog],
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
  const pinnedEconomyActions = economyActions.filter((a) => pinnedIds.includes(a.id));
  const tabEconomyActions = economyActions.filter((a) => a.economy === economyTab);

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
          <Button size="sm" onClick={() => setIsPrintOpen(true)}>
            <Printer size={14} aria-hidden="true" />
            <span>Print Sheet</span>
          </Button>
        </div>
      </header>

      {(pinnedWeapons.length > 0 || pinnedEconomyActions.length > 0) && (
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
          {pinnedEconomyActions.map((action) => {
            const firstDice = action.diceTriggers[0];
            const firstDc = action.dcTriggers[0];
            return (
              <Button
                key={action.id}
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (firstDice) {
                    roll(firstDice.formula, firstDice.label);
                  } else if (firstDc) {
                    roll('1d20', `${action.name} (${firstDc.label})`);
                  } else {
                    setEconomyTab(action.economy);
                  }
                }}
              >
                <Dices size={13} aria-hidden="true" />
                <span>
                  {action.name}
                  {firstDice ? ` (${firstDice.formula})` : firstDc ? ` (${firstDc.label})` : ''}
                </span>
              </Button>
            );
          })}
        </section>
      )}

      <VitalsBar
        hpCurrent={character.hp.current}
        hpMax={stats.maxHp}
        hpTemp={character.hp.temp}
        exhaustion={character.exhaustion}
        conditions={character.conditions}
        heroicInspiration={character.heroicInspiration}
        onOpenRest={(type) => setRestModalType(type)}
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

          {tabEconomyActions.length > 0 && (
            <Card title="Action Traits & Features">
              <div className="tc-weapon-list">
                {tabEconomyActions.map((action) => (
                  <ActionTraitRow
                    key={action.id}
                    action={action}
                    isPinned={pinnedIds.includes(action.id)}
                  />
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {(economyTab === 'bonus-action' || economyTab === 'reaction') && (
        <Card title={economyTab === 'bonus-action' ? 'Bonus Actions' : 'Reactions'}>
          <div className="tc-weapon-list">
            {tabEconomyActions.map((action) => (
              <ActionTraitRow
                key={action.id}
                action={action}
                isPinned={pinnedIds.includes(action.id)}
              />
            ))}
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
            {tabEconomyActions.length === 0 &&
              character.spells.filter((s) => s.prepared && s.castingTime === economyTab).length === 0 && (
              <p className="tc-play-identity__sub">
                No prepared {economyTab === 'bonus-action' ? 'bonus action' : 'reaction'} spells or features.
              </p>
            )}
          </div>
        </Card>
      )}

      {economyTab === 'passive' && (
        <PlayPassiveTab
          character={character}
          stats={stats}
          matchedSpecies={matchedSpecies}
          classCatalog={classCatalog}
          subclassCatalog={subclassCatalog}
        />
      )}

      <StatBreakdownModal
        open={Boolean(activeBreakdown)}
        breakdown={activeBreakdown}
        onClose={() => inspectStat(null)}
      />

      <CharacterPrintModal
        open={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        character={character}
        stats={stats}
        species={matchedSpecies ?? undefined}
        classes={classCatalog}
        subclasses={subclassCatalog}
      />

      <ConcentrationPrompt
        spellName={character.concentratingOn}
        conSaveBonus={stats.saves.con}
      />

      <RestModal
        open={restModalType !== null}
        initialRestType={restModalType ?? 'short'}
        character={character}
        conMod={stats.abilities.con.modifier}
        onClose={() => setRestModalType(null)}
      />
    </div>
  );
}
