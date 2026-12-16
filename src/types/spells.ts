import type { ActionEconomy } from '@/types/rules2024';

/**
 * The eight standard 5e schools of magic.
 */
export type StandardSpellSchool =
  | 'abjuration'
  | 'conjuration'
  | 'divination'
  | 'enchantment'
  | 'evocation'
  | 'illusion'
  | 'necromancy'
  | 'transmutation';

/**
 * A 2024 5e spell definition and preparation state.
 */
export interface Spell {
  id: string;
  name: string;
  level: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  school: StandardSpellSchool | (string & {});
  castingTime: ActionEconomy;
  range: string;
  components: {
    verbal: boolean;
    somatic: boolean;
    material?: string;
  };
  duration: string;
  concentration: boolean;
  ritual: boolean;
  prepared: boolean;
  alwaysPrepared?: boolean;
  description: string;
  higherLevels?: string;
  classes?: string[];
}
