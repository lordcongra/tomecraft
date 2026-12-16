import { Minus, Plus } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useCharacterStore } from '@/store/useCharacterStore';
import type { ResourcePool, SpellSlotPool } from '@/types';
import '@/features/play/play.css';

export interface ResourceTrackerProps {
  resources: ResourcePool[];
  spellSlots: SpellSlotPool[];
}

const RESET_LABELS: Record<ResourcePool['resetOn'], string> = {
  'short-rest': 'Short Rest',
  'long-rest': 'Long Rest',
  dawn: 'Dawn',
  initiative: 'Initiative',
  manual: 'Manual',
};

export function ResourceTracker({ resources, spellSlots }: ResourceTrackerProps) {
  const spendResource = useCharacterStore((s) => s.spendResource);
  const restoreResource = useCharacterStore((s) => s.restoreResource);
  const spendSpellSlot = useCharacterStore((s) => s.spendSpellSlot);
  const restoreSpellSlot = useCharacterStore((s) => s.restoreSpellSlot);

  return (
    <Card title="Resources & Spell Slots">
      <div className="tc-resource-list">
        {resources.map((pool) => (
          <div key={pool.id} className="tc-resource-row">
            <div className="tc-resource-row__info">
              <span className="tc-resource-row__name">{pool.name}</span>
              <div className="tc-weapon-row__actions">
                <Badge tone={pool.resetOn === 'short-rest' ? 'primary' : 'default'}>
                  {RESET_LABELS[pool.resetOn]}
                </Badge>
                {pool.sourceLabel && <Badge>{pool.sourceLabel}</Badge>}
              </div>
            </div>
            <div className="tc-resource-row__controls">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => spendResource(pool.id, 1)}
                disabled={pool.current <= 0}
                aria-label={`Spend ${pool.name}`}
              >
                <Minus size={14} aria-hidden="true" />
              </Button>
              <span className="tc-resource-row__count">
                {pool.current} / {pool.max}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => restoreResource(pool.id, 1)}
                disabled={pool.current >= pool.max}
                aria-label={`Restore ${pool.name}`}
              >
                <Plus size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ))}

        {spellSlots.map((slot) => (
          <div key={`slot-${slot.level}`} className="tc-resource-row">
            <div className="tc-resource-row__info">
              <span className="tc-resource-row__name">
                Level {slot.level} {slot.isPactMagic ? 'Pact Slot' : 'Spell Slot'}
              </span>
              <Badge tone={slot.resetOn === 'short-rest' ? 'primary' : 'default'}>
                {slot.resetOn === 'short-rest' ? 'Short Rest' : 'Long Rest'}
              </Badge>
            </div>
            <div className="tc-resource-row__controls">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => spendSpellSlot(slot.level)}
                disabled={slot.current <= 0}
                aria-label={`Spend level ${slot.level} spell slot`}
              >
                <Minus size={14} aria-hidden="true" />
              </Button>
              <span className="tc-resource-row__count">
                {slot.current} / {slot.max}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => restoreSpellSlot(slot.level)}
                disabled={slot.current >= slot.max}
                aria-label={`Restore level ${slot.level} spell slot`}
              >
                <Plus size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ))}

        {resources.length === 0 && spellSlots.length === 0 && (
          <p className="tc-play-identity__sub">No tracked resources or spell slots yet.</p>
        )}
      </div>
    </Card>
  );
}
