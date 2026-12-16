import { useState } from 'react';
import {
  Heart,
  Moon,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Badge, Button, Card, NumberSpinner } from '@/components/ui';
import { SRD_CONDITIONS } from '@/data/srdConditions';
import { useCharacterStore } from '@/store/useCharacterStore';
import type { ExhaustionLevel, RestType } from '@/types';
import '@/features/play/play.css';

export interface VitalsBarProps {
  hpCurrent: number;
  hpMax: number;
  hpTemp: number;
  exhaustion: ExhaustionLevel;
  conditions: string[];
  heroicInspiration: boolean;
  onOpenRest?: (restType: RestType) => void;
}

export function VitalsBar({
  hpCurrent,
  hpMax,
  hpTemp,
  exhaustion,
  conditions,
  heroicInspiration,
  onOpenRest,
}: VitalsBarProps) {
  const applyDamage = useCharacterStore((s) => s.applyDamage);
  const healHp = useCharacterStore((s) => s.healHp);
  const setTempHp = useCharacterStore((s) => s.setTempHp);
  const setExhaustion = useCharacterStore((s) => s.setExhaustion);
  const toggleCondition = useCharacterStore((s) => s.toggleCondition);
  const toggleHeroicInspiration = useCharacterStore((s) => s.toggleHeroicInspiration);
  const takeRest = useCharacterStore((s) => s.takeRest);
  const lastRestSummary = useCharacterStore((s) => s.lastRestSummary);

  const [hpDelta, setHpDelta] = useState(5);
  const [tempInput, setTempInput] = useState(hpTemp);
  const [showAllConditions, setShowAllConditions] = useState(false);

  const parsedDelta = Math.max(0, hpDelta);
  const parsedTemp = Math.max(0, tempInput);

  const visibleConditions = showAllConditions ? SRD_CONDITIONS : SRD_CONDITIONS.slice(0, 6);

  return (
    <Card
      title="Vitals & Rests"
      headerAction={
        <div className="tc-vitals__rests">
          <Button
            size="sm"
            variant={heroicInspiration ? 'primary' : 'default'}
            onClick={toggleHeroicInspiration}
            aria-pressed={heroicInspiration}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Heroic Inspiration</span>
          </Button>
          <Button size="sm" onClick={() => (onOpenRest ? onOpenRest('short') : takeRest('short'))}>
            <Sun size={14} aria-hidden="true" />
            <span>Short Rest</span>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => (onOpenRest ? onOpenRest('long') : takeRest('long'))}
          >
            <Moon size={14} aria-hidden="true" />
            <span>Long Rest</span>
          </Button>
        </div>
      }
    >
      <div className="tc-vitals">
        <div className="tc-vitals__row">
          <div className="tc-vitals__hp-display">
            <Heart size={20} color="var(--semantic-danger)" aria-hidden="true" />
            <span className="tc-vitals__hp-value">
              {hpCurrent} / {hpMax}
            </span>
            {hpTemp > 0 && (
              <Badge tone="primary">
                <Shield size={12} aria-hidden="true" />
                <span>+{hpTemp} Temp</span>
              </Badge>
            )}
          </div>

          <div className="tc-vitals__hp-controls">
            <NumberSpinner
              min={0}
              value={hpDelta}
              onChange={setHpDelta}
              ariaLabel="HP change amount"
            />
            <Button
              size="sm"
              variant="danger"
              onClick={() => applyDamage(parsedDelta)}
              disabled={parsedDelta <= 0}
            >
              Damage
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => healHp(parsedDelta)}
              disabled={parsedDelta <= 0}
            >
              Heal
            </Button>

            <NumberSpinner
              min={0}
              value={tempInput}
              onChange={setTempInput}
              ariaLabel="Temporary HP amount"
            />
            <Button size="sm" onClick={() => setTempHp(parsedTemp)}>
              Set Temp
            </Button>
          </div>
        </div>

        <div className="tc-vitals__row">
          <div className="tc-vitals__hp-controls" aria-label="2024 Exhaustion level">
            <span>Exhaustion (2024):</span>
            <NumberSpinner
              value={exhaustion}
              onChange={(val) => setExhaustion(val as ExhaustionLevel)}
              min={0}
              max={6}
              compact
              ariaLabel="2024 Exhaustion level"
            />
            {exhaustion > 0 && (
              <Badge tone="warning">
                -{exhaustion * 2} d20 / -{exhaustion * 5} ft
              </Badge>
            )}
          </div>

          {lastRestSummary && (
            <Badge tone="success">
              Last {lastRestSummary.restType} rest: +{lastRestSummary.hpRecovered} HP,{' '}
              {lastRestSummary.resetResources.length} pools reset
            </Badge>
          )}
        </div>

        <div>
          <div className="tc-vitals__conditions">
            {visibleConditions.map((cond) => {
              const active = conditions.some((c) => c.toLowerCase() === cond.id.toLowerCase());
              return (
                <button
                  key={cond.id}
                  type="button"
                  className={[
                    'tc-vitals__cond-btn',
                    active ? 'tc-vitals__cond-btn--active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => toggleCondition(cond.id)}
                  title={cond.summary}
                  aria-pressed={active}
                >
                  {cond.name}
                </button>
              );
            })}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowAllConditions((prev) => !prev)}
            >
              {showAllConditions ? 'Fewer' : 'All Conditions'}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
