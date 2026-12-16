import { Flame, MoonStar, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import type { Item } from '@/types';
import '@/features/play/play.css';

export interface ConditionalTogglesProps {
  conditions: string[];
  concentratingOn?: string;
  inventory: Item[];
}

const BUILTIN_TOGGLES = [
  { id: 'raging', label: 'Raging', icon: 'flame' },
  { id: 'in-dim-light', label: 'In Dim Light', icon: 'moon' },
] as const;

export function ConditionalToggles({
  conditions,
  concentratingOn,
  inventory,
}: ConditionalTogglesProps) {
  const toggleCondition = useCharacterStore((s) => s.toggleCondition);
  const setConcentratingOn = useCharacterStore((s) => s.setConcentratingOn);
  const packs = useHomebrewStore((s) => s.packs);
  const activePackId = useHomebrewStore((s) => s.activePackId);

  const dynamicConditionIds = new Set<string>();
  for (const item of inventory) {
    if (!item.equipped && !item.attuned) continue;
    for (const mod of item.modifiers) {
      if (mod.condition?.kind === 'condition-active' && typeof mod.condition.value === 'string') {
        dynamicConditionIds.add(mod.condition.value);
      }
    }
  }

  const activePack = packs.find((p) => p.id === activePackId);
  if (activePack) {
    for (const entry of activePack.entries) {
      for (const mod of entry.modifiers) {
        if (mod.condition?.kind === 'condition-active' && typeof mod.condition.value === 'string') {
          dynamicConditionIds.add(mod.condition.value);
        }
      }
    }
  }

  for (const builtin of BUILTIN_TOGGLES) {
    dynamicConditionIds.delete(builtin.id);
  }

  const isConcentrating = Boolean(concentratingOn);

  return (
    <Card title="Conditional States">
      <div className="tc-toggles">
        {BUILTIN_TOGGLES.map((toggle) => {
          const active = conditions.some((c) => c.toLowerCase() === toggle.id);
          return (
            <button
              key={toggle.id}
              type="button"
              className={['tc-toggle-pill', active ? 'tc-toggle-pill--active' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => toggleCondition(toggle.id)}
              aria-pressed={active}
            >
              {toggle.icon === 'flame' ? (
                <Flame size={14} aria-hidden="true" />
              ) : (
                <MoonStar size={14} aria-hidden="true" />
              )}
              <span>{toggle.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={['tc-toggle-pill', isConcentrating ? 'tc-toggle-pill--active' : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => setConcentratingOn(isConcentrating ? undefined : 'Active Spell')}
          aria-pressed={isConcentrating}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>
            {isConcentrating ? `Concentrating: ${concentratingOn}` : 'Concentrating'}
          </span>
        </button>

        {Array.from(dynamicConditionIds).map((condId) => {
          const active = conditions.some((c) => c.toLowerCase() === condId.toLowerCase());
          const label = condId
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
          return (
            <button
              key={condId}
              type="button"
              className={['tc-toggle-pill', active ? 'tc-toggle-pill--active' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => toggleCondition(condId)}
              aria-pressed={active}
            >
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
