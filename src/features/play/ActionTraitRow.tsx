import { Dices, Pin, PinOff, ShieldAlert } from 'lucide-react';
import { Badge, Button, DetailsDisclosure } from '@/components/ui';
import type { PlayEconomyAction } from '@/features/play/playActionUtils';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useDiceStore } from '@/store/useDiceStore';

export interface ActionTraitRowProps {
  action: PlayEconomyAction;
  isPinned: boolean;
}

export function ActionTraitRow({ action, isPinned }: ActionTraitRowProps) {
  const roll = useDiceStore((s) => s.roll);
  const togglePinnedAction = useCharacterStore((s) => s.togglePinnedAction);

  return (
    <div className="tc-weapon-row">
      <div className="tc-weapon-row__main">
        <div className="tc-weapon-row__title">
          <span>{action.name}</span>
          <Badge tone="default">{action.sourceKind}</Badge>
          <span className="tc-play-identity__sub">{action.source}</span>
        </div>

        <div className="tc-weapon-row__actions">
          {action.diceTriggers.map((trigger) => (
            <Button
              key={trigger.formula}
              size="sm"
              variant="primary"
              onClick={() => roll(trigger.formula, trigger.label)}
            >
              <Dices size={13} aria-hidden="true" />
              <span>{trigger.formula}</span>
            </Button>
          ))}

          {action.dcTriggers.map((dcTrigger) => (
            <Button
              key={dcTrigger.label}
              size="sm"
              variant="secondary"
              onClick={() => roll('1d20', `${action.name} (${dcTrigger.label})`)}
              title={`Roll d20 against ${dcTrigger.label}`}
            >
              <ShieldAlert size={13} aria-hidden="true" />
              <span>{dcTrigger.label}</span>
            </Button>
          ))}

          <Button
            size="sm"
            variant="ghost"
            onClick={() => togglePinnedAction(action.id)}
            aria-label={isPinned ? `Unpin ${action.name}` : `Pin ${action.name}`}
            title={isPinned ? 'Unpin from Quick-Bar' : 'Pin to Quick-Bar'}
          >
            {isPinned ? <PinOff size={14} aria-hidden="true" /> : <Pin size={14} aria-hidden="true" />}
          </Button>
        </div>
      </div>

      <DetailsDisclosure label="Details" summary={action.source}>
        <p>{action.description}</p>
      </DetailsDisclosure>
    </div>
  );
}
