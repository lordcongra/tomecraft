import { Button, NumberSpinner } from '@/components/ui';
import { SRD_CLASSES, SRD_WEAPON_MASTERIES } from '@/data';
import type { ItemKind, Spell, StandardSpellSchool, WeaponMastery } from '@/types';

const SPELLCASTING_CLASSES = SRD_CLASSES.filter((cls) => Boolean(cls.spellcastingAbility));

const SPELL_SCHOOLS: ReadonlyArray<StandardSpellSchool> = [
  'abjuration',
  'conjuration',
  'divination',
  'enchantment',
  'evocation',
  'illusion',
  'necromancy',
  'transmutation',
];

const ITEM_KINDS: ReadonlyArray<ItemKind> = [
  'weapon',
  'armor',
  'shield',
  'wondrous',
  'consumable',
  'tool',
  'gear',
];

export interface SpellDraft {
  level: Spell['level'];
  school: Spell['school'];
  castingTime: string;
  range: string;
  concentration: boolean;
  ritual: boolean;
  alwaysPrepared: boolean;
  classes: string[];
}

export interface ItemDraft {
  kind: ItemKind;
  weightLb: number;
  armorClassBase: number;
  damageDice: string;
  weaponMastery: WeaponMastery | '';
  requiresAttunement: boolean;
}

interface SpellAuthorFieldsProps {
  draft: SpellDraft;
  onChange: (next: SpellDraft) => void;
}

export function SpellAuthorFields({ draft, onChange }: SpellAuthorFieldsProps) {
  const isCustomSchool = !SPELL_SCHOOLS.includes(draft.school as StandardSpellSchool);

  const toggleClass = (classId: string) => {
    const exists = draft.classes.includes(classId);
    const next = exists
      ? draft.classes.filter((c) => c !== classId)
      : [...draft.classes, classId];
    onChange({ ...draft, classes: next });
  };

  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__field-grid">
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Level</span>
          <select
            aria-label="Workshop spell level"
            className="tc-homebrew__select"
            value={draft.level}
            onChange={(e) =>
              onChange({ ...draft, level: Number.parseInt(e.target.value, 10) as Spell['level'] })
            }
          >
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl === 0 ? 'Cantrip' : `Level ${lvl}`}
              </option>
            ))}
          </select>
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">School</span>
          <select
            aria-label="Workshop spell school"
            className="tc-homebrew__select"
            value={isCustomSchool ? 'custom' : draft.school}
            onChange={(e) => {
              const next = e.target.value;
              onChange({
                ...draft,
                school: next === 'custom' ? '' : (next as StandardSpellSchool),
              });
            }}
          >
            {SPELL_SCHOOLS.map((school) => (
              <option key={school} value={school}>
                {school}
              </option>
            ))}
            <option value="custom">Custom...</option>
          </select>
          {isCustomSchool && (
            <input
              aria-label="Custom spell school"
              placeholder="e.g. dunamancy"
              className="tc-homebrew__input"
              value={draft.school}
              onChange={(e) => onChange({ ...draft, school: e.target.value })}
            />
          )}
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Casting Time</span>
          <input
            aria-label="Workshop spell casting time"
            className="tc-homebrew__input"
            value={draft.castingTime}
            onChange={(e) => onChange({ ...draft, castingTime: e.target.value })}
          />
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Range</span>
          <input
            aria-label="Workshop spell range"
            className="tc-homebrew__input"
            value={draft.range}
            onChange={(e) => onChange({ ...draft, range: e.target.value })}
          />
        </label>
      </div>
      <div className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Class Spell Lists</span>
        <div className="tc-homebrew__pills" role="group" aria-label="Spell class lists">
          {SPELLCASTING_CLASSES.map((cls) => {
            const checked = draft.classes.includes(cls.id);
            return (
              <label
                key={cls.id}
                className="tc-homebrew__checkbox-pill"
                data-checked={checked ? 'true' : 'false'}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleClass(cls.id)}
                />
                <span>{cls.name}</span>
              </label>
            );
          })}
        </div>
      </div>
      <div className="tc-homebrew__actions">
        <Button
          size="sm"
          variant={draft.concentration ? 'primary' : 'ghost'}
          onClick={() => onChange({ ...draft, concentration: !draft.concentration })}
        >
          Concentration
        </Button>
        <Button
          size="sm"
          variant={draft.ritual ? 'primary' : 'ghost'}
          onClick={() => onChange({ ...draft, ritual: !draft.ritual })}
        >
          Ritual
        </Button>
        <Button
          size="sm"
          variant={draft.alwaysPrepared ? 'primary' : 'ghost'}
          onClick={() => onChange({ ...draft, alwaysPrepared: !draft.alwaysPrepared })}
        >
          Always Prepared / Granted
        </Button>
      </div>
    </div>
  );
}

interface ItemAuthorFieldsProps {
  draft: ItemDraft;
  onChange: (next: ItemDraft) => void;
}

export function ItemAuthorFields({ draft, onChange }: ItemAuthorFieldsProps) {
  return (
    <div className="tc-homebrew__stack">
      <div className="tc-homebrew__field-grid">
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Item Kind</span>
          <select
            aria-label="Workshop item kind"
            className="tc-homebrew__select"
            value={draft.kind}
            onChange={(e) => onChange({ ...draft, kind: e.target.value as ItemKind })}
          >
            {ITEM_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
          </select>
        </label>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Weight (lb)</span>
          <NumberSpinner
            ariaLabel="Workshop item weight"
            min={0}
            step={0.5}
            value={draft.weightLb}
            onChange={(weightLb) => onChange({ ...draft, weightLb })}
          />
        </label>
        {(draft.kind === 'armor' || draft.kind === 'shield') && (
          <label className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Base AC</span>
            <NumberSpinner
              ariaLabel="Workshop item base AC"
              min={0}
              max={99}
              value={draft.armorClassBase}
              onChange={(armorClassBase) => onChange({ ...draft, armorClassBase })}
            />
          </label>
        )}
        {draft.kind === 'weapon' && (
          <>
            <label className="tc-homebrew__stack" style={{ gap: 4 }}>
              <span className="tc-homebrew__label">Damage Dice</span>
              <input
                aria-label="Workshop weapon damage dice"
                placeholder="e.g. 1d8"
                className="tc-homebrew__input"
                value={draft.damageDice}
                onChange={(e) => onChange({ ...draft, damageDice: e.target.value })}
              />
            </label>
            <label className="tc-homebrew__stack" style={{ gap: 4 }}>
              <span className="tc-homebrew__label">Weapon Mastery</span>
              <select
                aria-label="Workshop weapon mastery"
                className="tc-homebrew__select"
                value={draft.weaponMastery}
                onChange={(e) =>
                  onChange({ ...draft, weaponMastery: e.target.value as WeaponMastery | '' })
                }
              >
                <option value="">No Mastery</option>
                {SRD_WEAPON_MASTERIES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>
      <div className="tc-homebrew__stack" style={{ gap: 4 }}>
        <span className="tc-homebrew__label">Class Spell Lists</span>
        <div className="tc-homebrew__pills" role="group" aria-label="Spell class lists">
          {SPELLCASTING_CLASSES.map((cls) => {
            const checked = draft.classes.includes(cls.id);
            return (
              <label
                key={cls.id}
                className="tc-homebrew__checkbox-pill"
                data-checked={checked ? 'true' : 'false'}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleClass(cls.id)}
                />
                <span>{cls.name}</span>
              </label>
            );
          })}
        </div>
      </div>
      <div className="tc-homebrew__actions">
        <Button
          size="sm"
          variant={draft.requiresAttunement ? 'primary' : 'ghost'}
          onClick={() => onChange({ ...draft, requiresAttunement: !draft.requiresAttunement })}
        >
          {draft.requiresAttunement ? 'Requires Attunement' : 'No Attunement'}
        </Button>
      </div>
    </div>
  );
}
