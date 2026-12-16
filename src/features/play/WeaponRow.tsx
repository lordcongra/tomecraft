import { useState } from 'react';
import { HelpCircle, Pin, PinOff, Sword } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { SRD_WEAPON_MASTERY_MAP } from '@/data/srdMasteries';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useDiceStore } from '@/store/useDiceStore';
import type { Item } from '@/types';
import '@/features/play/play.css';

export interface WeaponRowProps {
  weapon: Item;
  attackBonus: number;
  damageBonus: number;
  isPinned: boolean;
  hasMasteryUnlocked: boolean;
}

export function WeaponRow({
  weapon,
  attackBonus,
  damageBonus,
  isPinned,
  hasMasteryUnlocked,
}: WeaponRowProps) {
  const roll = useDiceStore((s) => s.roll);
  const togglePinnedAction = useCharacterStore((s) => s.togglePinnedAction);
  const [showMasteryRule, setShowMasteryRule] = useState(false);

  const mastery = weapon.weaponMastery ? SRD_WEAPON_MASTERY_MAP[weapon.weaponMastery] : undefined;
  const attackSign = attackBonus >= 0 ? '+' : '';
  const damageDice = weapon.damageDice ?? '1d4';
  const dmgSign = damageBonus > 0 ? `+${damageBonus}` : damageBonus < 0 ? `${damageBonus}` : '';
  const damageFormula = `${damageDice}${dmgSign}`;

  return (
    <div className="tc-weapon-row">
      <div className="tc-weapon-row__main">
        <div className="tc-weapon-row__title">
          <Sword size={16} color="var(--primary)" aria-hidden="true" />
          <span>{weapon.name}</span>
          {mastery && (
            <Badge
              tone={hasMasteryUnlocked ? 'primary' : 'default'}
              title={`${mastery.name} (${mastery.trigger}): ${mastery.summary}`}
            >
              <span>Mastery: {mastery.name}</span>
            </Badge>
          )}
          {mastery && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowMasteryRule((prev) => !prev)}
              aria-label={`Toggle ${mastery.name} mastery rules`}
              title={`${mastery.name}: ${mastery.trigger}`}
            >
              <HelpCircle size={14} aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="tc-weapon-row__actions">
          <Button
            size="sm"
            variant="primary"
            onClick={() => roll(`1d20${attackSign}${attackBonus}`, `${weapon.name} Attack`)}
          >
            Hit {attackSign}
            {attackBonus}
          </Button>
          <Button
            size="sm"
            onClick={() =>
              roll(damageFormula, `${weapon.name} Damage (${weapon.damageType ?? 'physical'})`)
            }
          >
            {damageFormula} {weapon.damageType ?? ''}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => togglePinnedAction(`weapon:${weapon.id}`)}
            aria-label={isPinned ? `Unpin ${weapon.name}` : `Pin ${weapon.name}`}
            title={isPinned ? 'Unpin from Quick-Bar' : 'Pin to Quick-Bar'}
          >
            {isPinned ? <PinOff size={14} aria-hidden="true" /> : <Pin size={14} aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {showMasteryRule && mastery && (
        <div className="tc-weapon-row__mastery-tip">
          <strong>
            {mastery.name} ({mastery.trigger}):
          </strong>{' '}
          {mastery.summary}
        </div>
      )}
    </div>
  );
}
