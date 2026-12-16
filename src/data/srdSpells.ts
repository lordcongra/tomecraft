import type { Spell } from '@/types';
import { SRD_CANTRIPS } from '@/data/spells/cantrips';
import { SRD_LEVEL1_SPELLS } from '@/data/spells/level1';
import { SRD_LEVEL1B_SPELLS } from '@/data/spells/level1b';
import { SRD_LEVEL2_SPELLS } from '@/data/spells/level2';
import { SRD_LEVEL3_SPELLS } from '@/data/spells/level3';
import { SRD_LEVEL4_5_SPELLS } from '@/data/spells/level4_5';
import { SRD_LEVEL6_7_SPELLS } from '@/data/spells/level6_7';
import { SRD_LEVEL8_9_SPELLS } from '@/data/spells/level8_9';

export const SRD_SPELLS: readonly Spell[] = [
  ...SRD_CANTRIPS,
  ...SRD_LEVEL1_SPELLS,
  ...SRD_LEVEL1B_SPELLS,
  ...SRD_LEVEL2_SPELLS,
  ...SRD_LEVEL3_SPELLS,
  ...SRD_LEVEL4_5_SPELLS,
  ...SRD_LEVEL6_7_SPELLS,
  ...SRD_LEVEL8_9_SPELLS,
];
