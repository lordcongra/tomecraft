import type { Modifier } from '@/types/modifiers';
import type { WeaponMastery } from '@/types/rules2024';

/**
 * Classification of inventory items.
 */
export type ItemKind =
  | 'weapon'
  | 'armor'
  | 'shield'
  | 'wondrous'
  | 'consumable'
  | 'tool'
  | 'gear';

/**
 * An equipment or inventory entry on a character sheet.
 */
export interface Item {
  id: string;
  name: string;
  kind: ItemKind;
  quantity: number;
  weightLb: number;
  costGp?: number;
  equipped: boolean;
  requiresAttunement: boolean;
  attuned: boolean;
  weaponMastery?: WeaponMastery;
  damageDice?: string;
  damageType?: string;
  armorClassBase?: number;
  modifiers: Modifier[];
  notes?: string;
}
