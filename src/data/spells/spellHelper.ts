import type { Spell } from '@/types';

export interface SpellInput {
  id: string;
  name: string;
  level: Spell['level'];
  school: Spell['school'];
  castingTime?: Spell['castingTime'];
  range: string;
  v?: boolean;
  s?: boolean;
  m?: string;
  duration: string;
  concentration?: boolean;
  ritual?: boolean;
  prepared?: boolean;
  classes: string[];
  description: string;
  higherLevels?: string;
}

/** Build a canonical Spell record with sensible 2024 defaults. */
export function sp(input: SpellInput): Spell {
  const spell: Spell = {
    id: input.id,
    name: input.name,
    level: input.level,
    school: input.school,
    castingTime: input.castingTime ?? 'action',
    range: input.range,
    components: {
      verbal: input.v ?? true,
      somatic: input.s ?? true,
      ...(input.m ? { material: input.m } : {}),
    },
    duration: input.duration,
    concentration: input.concentration ?? false,
    ritual: input.ritual ?? false,
    prepared: input.prepared ?? false,
    classes: input.classes,
    description: input.description,
  };
  if (input.higherLevels) {
    spell.higherLevels = input.higherLevels;
  }
  return spell;
}
