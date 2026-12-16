import { useMemo } from 'react';
import { Printer } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import type { Character } from '@/types';
import type { CatalogClass, CatalogSpecies, CatalogSubclass } from '@/utils/catalogResolver';
import { buildPrintSheetData, type PrintSpellEntry, type PrintTraitEntry } from '@/utils/printSheetBuilder';
import type { ResolvedCharacterStats } from '@/utils/statResolver';
import '@/features/play/print.css';

export interface CharacterPrintModalProps {
  open: boolean;
  onClose: () => void;
  character: Character;
  stats: ResolvedCharacterStats;
  species?: CatalogSpecies;
  classes?: CatalogClass[];
  subclasses?: CatalogSubclass[];
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

function SpellList({ spells }: { spells: PrintSpellEntry[] }) {
  return (
    <ul className="tc-print-list">
      {spells.map((spell) => (
        <li key={spell.id} className="tc-print-item">
          <div className="tc-print-item__head">
            <span className="tc-print-item__name">
              {spell.name} ({spell.level === 0 ? 'Cantrip' : `Lv ${spell.level}`}, {spell.school})
            </span>
            <span className="tc-print-item__meta">
              {spell.castingTime} • {spell.range} • {spell.duration}
              {spell.concentration ? ' • Concentration' : ''}
              {spell.ritual ? ' • Ritual' : ''}
              {spell.components ? ` • ${spell.components}` : ''}
            </span>
          </div>
          <p className="tc-print-item__desc">{spell.description}</p>
        </li>
      ))}
    </ul>
  );
}

function TraitList({ traits }: { traits: PrintTraitEntry[] }) {
  return (
    <ul className="tc-print-list">
      {traits.map((trait) => (
        <li key={trait.id} className="tc-print-item">
          <div className="tc-print-item__head">
            <span className="tc-print-item__name">{trait.name}</span>
            <Badge>{trait.source}</Badge>
          </div>
          {trait.description && <p className="tc-print-item__desc">{trait.description}</p>}
        </li>
      ))}
    </ul>
  );
}

export function CharacterPrintModal({
  open,
  onClose,
  character,
  stats,
  species,
  classes,
  subclasses,
}: CharacterPrintModalProps) {
  const sheet = useMemo(
    () =>
      buildPrintSheetData({
        character,
        stats,
        species,
        classes,
        subclasses,
      }),
    [character, stats, species, classes, subclasses],
  );

  const { identity, combatVitals, actions, bonusActions, reactions, spellsByLevel, skillsFeatsAndPassives } =
    sheet;

  const speedSummary = [
    `Walk ${combatVitals.speeds.walk} ft`,
    combatVitals.speeds.fly > 0 ? `Fly ${combatVitals.speeds.fly} ft` : null,
    combatVitals.speeds.swim > 0 ? `Swim ${combatVitals.speeds.swim} ft` : null,
    combatVitals.speeds.climb > 0 ? `Climb ${combatVitals.speeds.climb} ft` : null,
  ]
    .filter(Boolean)
    .join(' / ');

  return (
    <Modal
      open={open}
      title={`${identity.name} — Printable Reference Sheet`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            <span>Print / Save PDF</span>
          </Button>
        </>
      }
    >
      <div className="tc-print-sheet">
        <header className="tc-print-header">
          <div>
            <h1 className="tc-print-header__title">{identity.name}</h1>
            <p className="tc-print-header__sub">
              Level {identity.level} {identity.speciesName} {identity.classSummary} — {identity.background}
              {identity.size ? ` (${identity.size})` : ''}
            </p>
          </div>
          <div className="tc-print-header__flags">
            {identity.heroicInspiration && <Badge tone="primary">Heroic Inspiration</Badge>}
            {identity.concentratingOn && <Badge tone="primary">Conc: {identity.concentratingOn}</Badge>}
            {identity.exhaustion > 0 && <Badge tone="warning">Exhaustion {identity.exhaustion}</Badge>}
            {identity.conditions.map((cond) => (
              <Badge key={cond} tone="danger">
                {cond}
              </Badge>
            ))}
          </div>
        </header>

        <section className="tc-print-section">
          <h2 className="tc-print-section__title">Combat &amp; Vitals</h2>
          <div className="tc-print-vitals-grid">
            <div className="tc-print-stat-box">
              <span className="tc-print-stat-box__label">Armor Class</span>
              <span className="tc-print-stat-box__value">{combatVitals.ac}</span>
            </div>
            <div className="tc-print-stat-box">
              <span className="tc-print-stat-box__label">Hit Points</span>
              <span className="tc-print-stat-box__value">
                {combatVitals.currentHp} / {combatVitals.maxHp}
                {combatVitals.tempHp > 0 ? ` (+${combatVitals.tempHp})` : ''}
              </span>
            </div>
            <div className="tc-print-stat-box">
              <span className="tc-print-stat-box__label">Hit Dice</span>
              <span className="tc-print-stat-box__value">
                {combatVitals.hitDice.map((h) => `${h.remaining}/${h.total}${h.die}`).join(', ')}
              </span>
            </div>
            <div className="tc-print-stat-box">
              <span className="tc-print-stat-box__label">Initiative</span>
              <span className="tc-print-stat-box__value">{formatSigned(combatVitals.initiative)}</span>
            </div>
            <div className="tc-print-stat-box">
              <span className="tc-print-stat-box__label">Proficiency</span>
              <span className="tc-print-stat-box__value">{formatSigned(combatVitals.proficiencyBonus)}</span>
            </div>
            <div className="tc-print-stat-box">
              <span className="tc-print-stat-box__label">Speeds</span>
              <span className="tc-print-stat-box__value">{speedSummary}</span>
            </div>
            {combatVitals.darkvision !== null && (
              <div className="tc-print-stat-box">
                <span className="tc-print-stat-box__label">Darkvision</span>
                <span className="tc-print-stat-box__value">{combatVitals.darkvision} ft</span>
              </div>
            )}
          </div>

          <div className="tc-print-abilities-grid">
            {combatVitals.abilities.map((ab) => (
              <div key={ab.key} className="tc-print-stat-box">
                <span className="tc-print-stat-box__label">{ab.label}</span>
                <span className="tc-print-stat-box__value">
                  {formatSigned(ab.modifier)} ({ab.score})
                </span>
              </div>
            ))}
          </div>

          <div className="tc-print-two-col">
            <div>
              <h3 className="tc-print-subgroup-title">Saving Throws</h3>
              <div className="tc-print-skills-grid">
                {combatVitals.savingThrows.map((save) => (
                  <div
                    key={save.key}
                    className={`tc-print-skill-row ${save.proficient ? 'tc-print-skill-row--prof' : ''}`}
                  >
                    <span>
                      {save.proficient ? '● ' : '○ '}
                      {save.label}
                    </span>
                    <span>{formatSigned(save.bonus)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="tc-print-subgroup-title">Resources &amp; Resistances</h3>
              <ul className="tc-print-list">
                {combatVitals.resources.map((res) => (
                  <li key={res.id} className="tc-print-skill-row">
                    <span>
                      {res.name} ({res.resetOn} rest)
                    </span>
                    <span>
                      {res.current} / {res.max}
                    </span>
                  </li>
                ))}
                {combatVitals.resistancesAndImmunities.length > 0 && (
                  <li className="tc-print-item__meta">
                    Resistances/Immunities: {combatVitals.resistancesAndImmunities.join(', ')}
                  </li>
                )}
                {combatVitals.weaponMasteries.length > 0 && (
                  <li className="tc-print-item__meta">
                    Weapon Masteries: {combatVitals.weaponMasteries.map((m) => m.name).join(', ')}
                  </li>
                )}
              </ul>
            </div>
          </div>
        </section>

        <section className="tc-print-section">
          <h2 className="tc-print-section__title">Actions</h2>
          {actions.weaponAttacks.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Weapon Attacks</h3>
              <ul className="tc-print-list">
                {actions.weaponAttacks.map((wpn) => (
                  <li key={wpn.id} className="tc-print-item">
                    <div className="tc-print-item__head">
                      <span className="tc-print-item__name">{wpn.name}</span>
                      <span className="tc-print-item__meta">
                        To Hit {formatSigned(wpn.toHit)} • {wpn.damageFormula} {wpn.damageType}
                        {wpn.mastery ? ` • Mastery: ${wpn.mastery}` : ''}
                      </span>
                    </div>
                    {wpn.notes && <p className="tc-print-item__desc">{wpn.notes}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 className="tc-print-subgroup-title">Standard 2024 Combat Maneuvers</h3>
          <div className="tc-print-two-col">
            {actions.standardManeuvers.map((maneuver) => (
              <div key={maneuver.name} className="tc-print-item">
                <span className="tc-print-item__name">{maneuver.name}</span>
                <p className="tc-print-item__desc">{maneuver.summary}</p>
              </div>
            ))}
          </div>

          {actions.spells.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Action Spells</h3>
              <SpellList spells={actions.spells} />
            </>
          )}

          {actions.traits.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Action Traits &amp; Features</h3>
              <TraitList traits={actions.traits} />
            </>
          )}
        </section>

        {(bonusActions.spells.length > 0 || bonusActions.traits.length > 0) && (
          <section className="tc-print-section">
            <h2 className="tc-print-section__title">Bonus Actions</h2>
            {bonusActions.spells.length > 0 && (
              <>
                <h3 className="tc-print-subgroup-title">Bonus Action Spells</h3>
                <SpellList spells={bonusActions.spells} />
              </>
            )}
            {bonusActions.traits.length > 0 && (
              <>
                <h3 className="tc-print-subgroup-title">Bonus Action Traits &amp; Features</h3>
                <TraitList traits={bonusActions.traits} />
              </>
            )}
          </section>
        )}

        <section className="tc-print-section">
          <h2 className="tc-print-section__title">Reactions</h2>
          <ul className="tc-print-list">
            {reactions.standardReactions.map((rx) => (
              <li key={rx.name} className="tc-print-item">
                <span className="tc-print-item__name">{rx.name}</span>
                <p className="tc-print-item__desc">{rx.summary}</p>
              </li>
            ))}
          </ul>
          {reactions.spells.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Reaction Spells</h3>
              <SpellList spells={reactions.spells} />
            </>
          )}
          {reactions.traits.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Reaction Traits &amp; Features</h3>
              <TraitList traits={reactions.traits} />
            </>
          )}
        </section>

        {spellsByLevel.levels.length > 0 && (
          <section className="tc-print-section">
            <h2 className="tc-print-section__title">
              Spells (Save DC {spellsByLevel.spellSaveDc} • Attack {formatSigned(spellsByLevel.spellAttackBonus)})
            </h2>
            {spellsByLevel.levels.map((group) => (
              <div key={group.level}>
                <h3 className="tc-print-subgroup-title">
                  {group.label}
                  {group.slotsMax !== undefined ? ` (${group.slotsCurrent}/${group.slotsMax} slots)` : ''}
                </h3>
                <SpellList spells={group.spells} />
              </div>
            ))}
          </section>
        )}

        <section className="tc-print-section">
          <h2 className="tc-print-section__title">Skills, Feats &amp; Passive Traits</h2>
          <h3 className="tc-print-subgroup-title">Skills</h3>
          <div className="tc-print-skills-grid">
            {skillsFeatsAndPassives.skills.map((skill) => (
              <div
                key={skill.id}
                className={`tc-print-skill-row ${skill.proficient || skill.expertise ? 'tc-print-skill-row--prof' : ''}`}
              >
                <span>
                  {skill.expertise ? '◆ ' : skill.proficient ? '● ' : '○ '}
                  {skill.name} ({skill.ability.toUpperCase()})
                </span>
                <span>{formatSigned(skill.bonus)}</span>
              </div>
            ))}
          </div>

          {skillsFeatsAndPassives.feats.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Feats</h3>
              <ul className="tc-print-list">
                {skillsFeatsAndPassives.feats.map((feat) => (
                  <li key={feat.id} className="tc-print-item">
                    <div className="tc-print-item__head">
                      <span className="tc-print-item__name">{feat.name}</span>
                      <Badge>{feat.sourceLabel}</Badge>
                    </div>
                    {feat.description && <p className="tc-print-item__desc">{feat.description}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}

          {skillsFeatsAndPassives.passiveTraits.length > 0 && (
            <>
              <h3 className="tc-print-subgroup-title">Passive Species &amp; Class Traits</h3>
              <TraitList traits={skillsFeatsAndPassives.passiveTraits} />
            </>
          )}
        </section>
      </div>
    </Modal>
  );
}
