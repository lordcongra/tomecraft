import type { Item } from '@/types';
import { SRD_ARMOR } from '@/data/equipment/armor';
import { SRD_GEAR } from '@/data/equipment/gear';
import { SRD_WEAPONS } from '@/data/equipment/weapons';

export const SRD_EQUIPMENT: readonly Item[] = [
  ...SRD_WEAPONS,
  ...SRD_ARMOR,
  ...SRD_GEAR,
];
