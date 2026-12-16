import type { Item, ItemKind, Modifier, WeaponMastery } from '@/types';

export interface WeaponInput {
  id: string;
  name: string;
  weightLb: number;
  costGp: number;
  weaponMastery: WeaponMastery;
  damageDice: string;
  damageType: string;
  notes: string;
}

export interface ArmorInput {
  id: string;
  name: string;
  kind?: 'armor' | 'shield';
  weightLb: number;
  costGp: number;
  armorClassBase: number;
  notes: string;
}

export interface GearInput {
  id: string;
  name: string;
  kind: ItemKind;
  quantity?: number;
  weightLb: number;
  costGp: number;
  requiresAttunement?: boolean;
  modifiers?: Modifier[];
  notes: string;
}

/** Build a canonical weapon Item record. */
export function wp(input: WeaponInput): Item {
  return {
    id: input.id,
    name: input.name,
    kind: 'weapon',
    quantity: 1,
    weightLb: input.weightLb,
    costGp: input.costGp,
    equipped: false,
    requiresAttunement: false,
    attuned: false,
    weaponMastery: input.weaponMastery,
    damageDice: input.damageDice,
    damageType: input.damageType,
    modifiers: [],
    notes: input.notes,
  };
}

/** Build a canonical armor or shield Item record. */
export function ar(input: ArmorInput): Item {
  return {
    id: input.id,
    name: input.name,
    kind: input.kind ?? 'armor',
    quantity: 1,
    weightLb: input.weightLb,
    costGp: input.costGp,
    equipped: false,
    requiresAttunement: false,
    attuned: false,
    armorClassBase: input.armorClassBase,
    modifiers: [],
    notes: input.notes,
  };
}

/** Build a canonical gear, consumable, tool, or wondrous Item record. */
export function gr(input: GearInput): Item {
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    quantity: input.quantity ?? 1,
    weightLb: input.weightLb,
    costGp: input.costGp,
    equipped: false,
    requiresAttunement: input.requiresAttunement ?? false,
    attuned: false,
    modifiers: input.modifiers ?? [],
    notes: input.notes,
  };
}
