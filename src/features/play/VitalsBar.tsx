import { useState } from 'react';
import {
  Campfire,
  Heart,
  Minus,
  Moon,
  Plus,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { SRD_CONDITIONS } from '@/data/srdConditions';
import { useCharacterStore } from '@/store/useCharacterStore';
import type { ExhaustionLevel } from '@/types';
import '@/features/play/play.css';

export interface VitalsBarProps {
  hpCurrent: number;
  hpMax: number;
  hpTemp: number;
  exhaustion: ExhaustionLevel;
  conditions: string[];
  heroicInspiration: boolean;
}

export function VitalsBar({
  hpCurrent,
  hpMax,
  hpTemp,
  exhaustion,
  conditions,
  heroicInspiration,
}: VitalsBarProps) {
  const applyDamage = useCharacterStore((s) => s.applyDamage);
  const healHp = useCharacterStore((s) => s.healHp);
  const setTempHp = useCharacterStore((s) => s.setTempHp);
  const setExhaustion = useCharacterStore((s) => s.setExhaustion);
  const toggleCondition = useCharacterStore((s) => s.toggleCondition);
  const toggleHeroicInspiration = useCharacterStore((s) => s.toggleHeroicInspiration);
  const takeRest = useCharacterStore((s) => s.takeRest);
  const lastRestSummary = useCharacterStore((s) => s.lastRestSummary);

  const [hpDelta, setHpDelta] = useState('5');
  const [tempInput, setTempInput] = useState(String(hpTemp));
  const [showAllConditions, setShowAllConditions] = useState(false);

  const parsedDelta = Math.max(0, Number.parseInt(hpDelta, 10) || 0);
  const parsedTemp = Math.max(0, Number.parseInt(tempInput, 10) || 0);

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
          <Button size="sm" onClick={() => takeRest('short')}>
            <Sun size={14} aria-hidden="true" />
            <span>Short Rest</span>
          </Button>
          <Button size="sm" variant="secondary" onClick={() => takeRest('long')}>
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
            <input
              type="number"
              min={0}
              className="tc-vitals__input"
              value={hpDelta}
              onChange={(e) => setHpDelta(e.target.value)}
              aria-label="HP change amount"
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

            <input
              type="number"
              min={0}
              className="tc-vitals__input"
              value={tempInput}
              onChange={(e) => setTempInput(e.target.value)}
              aria-label="Temporary HP amount"
            />
            <Button size="sm" onClick={() => setTempHp(parsedTemp)}>
              Set Temp
            </Button>
          </div>
        </div>

        <div className="tc-vitals__row">
          <div className="tc-vitals__stepper" aria-label="2024 Exhaustion level">
            <span>Exhaustion (2024):</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setExhaustion(Math.max(0, exhaustion - 1) as ExhaustionLevel)}
              disabled={exhaustion <= 0}
              aria-label="Decrease exhaustion"
            >
              <Minus size={14} aria-hidden="true" />
            </Button>
            <span className="tc-vitals__stepper-val">{exhaustion}</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setExhaustion(Math.min(6, exhaustion + 1) as ExhaustionLevel)}
              disabled={exhaustion >= 6}
              aria-label="Increase exhaustion"
            >
              <Plus size={14} aria-hidden="true" />
            </Button>
            {exhaustion > 0 && (
              <Badge tone="warning">
                -{exhaustion * 2} d20 / -{exhaustion * 5} ft
              </Badge>
            )}
          </div>

          {lastRestSummary && (
            <Badge tone="success">
              Last {lastRestSummary.restType} rest: +{lastRestSummary.hpRestored} HP,{' '}
              {lastRestSummary.resourcesRestored.length} pools reset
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
