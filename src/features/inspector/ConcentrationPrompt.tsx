import { useState } from 'react';
import { ShieldAlert, Sparkles } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useDiceStore } from '@/store/useDiceStore';
import '@/features/inspector/inspector.css';

export interface ConcentrationPromptProps {
  spellName?: string;
  conSaveBonus: number;
}

export function ConcentrationPrompt({ spellName, conSaveBonus }: ConcentrationPromptProps) {
  const pendingDamage = useCharacterStore((s) => s.pendingConcentrationDamage);
  const clearPendingConcentration = useCharacterStore((s) => s.clearPendingConcentration);
  const setConcentratingOn = useCharacterStore((s) => s.setConcentratingOn);
  const roll = useDiceStore((s) => s.roll);

  const [lastRoll, setLastRoll] = useState<{ total: number; passed: boolean } | null>(null);

  if (pendingDamage === null || !spellName) {
    return null;
  }

  const dc = Math.max(10, Math.floor(pendingDamage / 2));

  const handleRollConSave = () => {
    const sign = conSaveBonus >= 0 ? '+' : '';
    const entry = roll(`1d20${sign}${conSaveBonus}`, `Concentration Save (${spellName})`);
    const passed = entry.result.total >= dc;
    setLastRoll({ total: entry.result.total, passed });
  };

  const handleKeepConcentration = () => {
    setLastRoll(null);
    clearPendingConcentration();
  };

  const handleDropConcentration = () => {
    setLastRoll(null);
    setConcentratingOn(undefined);
    clearPendingConcentration();
  };

  return (
    <Modal
      open={true}
      title="Concentration Check"
      onClose={handleKeepConcentration}
      footer={
        <>
          <Button variant="danger" size="sm" onClick={handleDropConcentration}>
            Drop Concentration
          </Button>
          <Button variant="primary" size="sm" onClick={handleKeepConcentration}>
            Maintain Spell
          </Button>
        </>
      }
    >
      <div className="tc-concentration-body">
        <p>
          You took <strong>{pendingDamage}</strong> damage while concentrating on{' '}
          <strong>{spellName}</strong>.
        </p>

        <div className="tc-concentration-dc">
          <div>
            <div>Constitution Saving Throw</div>
            <Badge tone="warning">
              <ShieldAlert size={12} aria-hidden="true" />
              <span>max(10, floor({pendingDamage} / 2))</span>
            </Badge>
          </div>
          <span className="tc-concentration-dc__value">DC {dc}</span>
        </div>

        <Button variant="secondary" onClick={handleRollConSave}>
          <Sparkles size={16} aria-hidden="true" />
          <span>
            Roll Con Save (1d20{conSaveBonus >= 0 ? `+${conSaveBonus}` : conSaveBonus})
          </span>
        </Button>

        {lastRoll && (
          <div className="tc-concentration-result">
            Rolled <strong>{lastRoll.total}</strong> vs DC {dc} —{' '}
            <Badge tone={lastRoll.passed ? 'success' : 'danger'}>
              {lastRoll.passed ? 'Maintained' : 'Concentration Broken'}
            </Badge>
          </div>
        )}
      </div>
    </Modal>
  );
}
