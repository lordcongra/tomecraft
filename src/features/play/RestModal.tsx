import { useEffect, useState } from 'react';
import { Dices, Heart, Moon, Sun, X } from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useDiceStore } from '@/store/useDiceStore';
import type { Character, RestType } from '@/types';
import { computeHitDieHeal, getDefaultHitDieAverage } from '@/utils/restEngine';

export interface RestModalProps {
  open: boolean;
  initialRestType: RestType;
  character: Character;
  conMod: number;
  onClose: () => void;
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function RestModal({
  open,
  initialRestType,
  character,
  conMod,
  onClose,
}: RestModalProps) {
  const takeRest = useCharacterStore((s) => s.takeRest);
  const lastRestSummary = useCharacterStore((s) => s.lastRestSummary);
  const roll = useDiceStore((s) => s.roll);

  const [restType, setRestType] = useState<RestType>(initialRestType);
  const [hitDieRolls, setHitDieRolls] = useState<Record<string, number[]>>({});
  const [clearConditions, setClearConditions] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setRestType(initialRestType);
      setHitDieRolls({});
      setClearConditions([]);
    }
  }, [open, initialRestType]);

  const handleRollHitDie = (classId: string, className: string, hitDie: 6 | 8 | 10 | 12, maxAvailable: number) => {
    const current = hitDieRolls[classId] ?? [];
    if (current.length >= maxAvailable) return;
    const entry = roll(`1d${hitDie}`, `${className} Hit Die (Short Rest)`);
    const rolledValue = entry.result.terms[0]?.rolls[0]?.value ?? getDefaultHitDieAverage(hitDie);
    setHitDieRolls((prev) => ({
      ...prev,
      [classId]: [...(prev[classId] ?? []), rolledValue],
    }));
  };

  const handleAddAverageHitDie = (classId: string, hitDie: 6 | 8 | 10 | 12, maxAvailable: number) => {
    const current = hitDieRolls[classId] ?? [];
    if (current.length >= maxAvailable) return;
    const avg = getDefaultHitDieAverage(hitDie);
    setHitDieRolls((prev) => ({
      ...prev,
      [classId]: [...(prev[classId] ?? []), avg],
    }));
  };

  const handleRemoveHitDie = (classId: string, index: number) => {
    setHitDieRolls((prev) => ({
      ...prev,
      [classId]: (prev[classId] ?? []).filter((_, idx) => idx !== index),
    }));
  };

  const toggleClearCondition = (cond: string) => {
    setClearConditions((prev) =>
      prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond],
    );
  };

  const totalProjectedHeal = character.classes.reduce((sum, cls) => {
    const rolls = hitDieRolls[cls.classId] ?? [];
    return sum + rolls.reduce((dieSum, r) => dieSum + computeHitDieHeal(r, conMod), 0);
  }, 0);

  const projectedHpAfter = Math.min(character.hp.max, character.hp.current + totalProjectedHeal);
  const totalHitDiceSpentInModal = Object.values(hitDieRolls).reduce(
    (sum, rolls) => sum + rolls.length,
    0,
  );
  const totalHitDiceUsed = character.classes.reduce((sum, cls) => sum + cls.hitDiceUsed, 0);

  const handleConfirmRest = () => {
    if (restType === 'short') {
      const hitDiceToSpend: Record<string, number> = {};
      for (const [classId, rolls] of Object.entries(hitDieRolls)) {
        if (rolls.length > 0) {
          hitDiceToSpend[classId] = rolls.length;
        }
      }
      takeRest('short', {
        hitDiceToSpend,
        hitDieRolls,
        clearConditions,
      });
      setHitDieRolls({});
      setClearConditions([]);
      return;
    }

    takeRest('long', { clearConditions });
    setClearConditions([]);
  };

  return (
    <Modal
      open={open}
      title={restType === 'short' ? 'Short Rest' : 'Long Rest'}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" variant="primary" onClick={handleConfirmRest}>
            {restType === 'short' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
            <span>{restType === 'short' ? 'Complete Short Rest' : 'Complete Long Rest'}</span>
          </Button>
        </>
      }
    >
      <div className="tc-rest-modal">
        <div className="tc-rest-modal__tabs" role="tablist" aria-label="Rest type">
          <Button
            size="sm"
            variant={restType === 'short' ? 'primary' : 'default'}
            role="tab"
            aria-selected={restType === 'short'}
            onClick={() => setRestType('short')}
          >
            <Sun size={14} aria-hidden="true" />
            <span>Short Rest</span>
          </Button>
          <Button
            size="sm"
            variant={restType === 'long' ? 'primary' : 'default'}
            role="tab"
            aria-selected={restType === 'long'}
            onClick={() => setRestType('long')}
          >
            <Moon size={14} aria-hidden="true" />
            <span>Long Rest</span>
          </Button>
        </div>

        <div className="tc-rest-modal__hp-banner">
          <Heart size={16} color="var(--semantic-danger)" aria-hidden="true" />
          <span>
            Current HP: <strong>{character.hp.current} / {character.hp.max}</strong>
          </span>
          {restType === 'short' && totalHitDiceSpentInModal > 0 && (
            <Badge tone="success">
              Projected: {projectedHpAfter} / {character.hp.max} (+{projectedHpAfter - character.hp.current} HP)
            </Badge>
          )}
          {restType === 'long' && (
            <Badge tone="success">
              Full HP ({character.hp.max}), +{totalHitDiceUsed} Hit Dice recovered
            </Badge>
          )}
        </div>

        {restType === 'short' && (
          <Card title={`Spend Hit Dice (CON ${formatSigned(conMod)})`}>
            <div className="tc-weapon-list">
              {character.classes.map((cls) => {
                const available = Math.max(0, cls.level - cls.hitDiceUsed);
                const queuedRolls = hitDieRolls[cls.classId] ?? [];
                const remainingAfterQueue = Math.max(0, available - queuedRolls.length);
                const avg = getDefaultHitDieAverage(cls.hitDie);

                return (
                  <div key={cls.classId} className="tc-weapon-row">
                    <div className="tc-weapon-row__main">
                      <div className="tc-weapon-row__title">
                        <span>{cls.className}</span>
                        <Badge tone="primary">d{cls.hitDie}</Badge>
                        <span className="tc-play-identity__sub">
                          {remainingAfterQueue} / {cls.level} available
                        </span>
                      </div>

                      <div className="tc-weapon-row__actions">
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={remainingAfterQueue <= 0}
                          onClick={() => handleRollHitDie(cls.classId, cls.className, cls.hitDie, available)}
                        >
                          <Dices size={13} aria-hidden="true" />
                          <span>Roll d{cls.hitDie}</span>
                        </Button>
                        <Button
                          size="sm"
                          disabled={remainingAfterQueue <= 0}
                          onClick={() => handleAddAverageHitDie(cls.classId, cls.hitDie, available)}
                        >
                          <span>Avg ({avg})</span>
                        </Button>
                      </div>
                    </div>

                    {queuedRolls.length > 0 && (
                      <div className="tc-rest-modal__dice-chips">
                        {queuedRolls.map((dieRoll, idx) => {
                          const healed = computeHitDieHeal(dieRoll, conMod);
                          return (
                            <span key={`${cls.classId}-${idx}`} className="tc-rest-modal__die-chip">
                              <span>
                                d{cls.hitDie}: {dieRoll} {formatSigned(conMod)} = +{healed} HP
                              </span>
                              <button
                                type="button"
                                className="tc-rest-modal__die-remove"
                                aria-label={`Remove ${cls.className} hit die ${idx + 1}`}
                                onClick={() => handleRemoveHitDie(cls.classId, idx)}
                              >
                                <X size={12} aria-hidden="true" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {character.conditions.length > 0 && (
          <Card title="Clear Conditions">
            <div className="tc-vitals__conditions">
              {character.conditions.map((cond) => {
                const selected = clearConditions.includes(cond);
                return (
                  <button
                    key={cond}
                    type="button"
                    className={`tc-vitals__cond-btn${selected ? ' tc-vitals__cond-btn--active' : ''}`}
                    aria-pressed={selected}
                    onClick={() => toggleClearCondition(cond)}
                  >
                    {cond}
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {lastRestSummary && (
          <Card title={`Last ${lastRestSummary.restType === 'short' ? 'Short' : 'Long'} Rest Summary`}>
            <div className="tc-rest-modal__summary">
              <div className="tc-rest-modal__summary-row">
                <Badge tone="success">
                  HP: {lastRestSummary.hpBefore} → {lastRestSummary.hpAfter} (+{lastRestSummary.hpRecovered})
                </Badge>
                {lastRestSummary.hitDiceSpent > 0 && (
                  <Badge tone="primary">Hit Dice Spent: {lastRestSummary.hitDiceSpent}</Badge>
                )}
                {lastRestSummary.hitDiceRecovered > 0 && (
                  <Badge tone="primary">Hit Dice Recovered: {lastRestSummary.hitDiceRecovered}</Badge>
                )}
                {lastRestSummary.tempHpCleared > 0 && (
                  <Badge tone="warning">Temp HP Cleared: {lastRestSummary.tempHpCleared}</Badge>
                )}
              </div>
              {lastRestSummary.resetResources.length > 0 && (
                <p className="tc-play-identity__sub">
                  <strong>Pools Reset:</strong> {lastRestSummary.resetResources.join(', ')}
                </p>
              )}
              {lastRestSummary.resetSpellSlotLevels.length > 0 && (
                <p className="tc-play-identity__sub">
                  <strong>Spell Slots Reset:</strong> Level{' '}
                  {lastRestSummary.resetSpellSlotLevels.join(', ')}
                </p>
              )}
              {lastRestSummary.clearedConditions.length > 0 && (
                <p className="tc-play-identity__sub">
                  <strong>Conditions Cleared:</strong> {lastRestSummary.clearedConditions.join(', ')}
                </p>
              )}
            </div>
          </Card>
        )}
      </div>
    </Modal>
  );
}
