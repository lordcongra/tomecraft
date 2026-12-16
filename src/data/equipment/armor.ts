import type { Item } from '@/types';
import { ar } from '@/data/equipment/itemHelper';

export const SRD_ARMOR: readonly Item[] = [
  // Light Armor
  ar({ id: 'padded-armor', name: 'Padded Armor', weightLb: 8, costGp: 5, armorClassBase: 11, notes: 'Light Armor: AC 11 + Dex modifier (Disadvantage on Stealth).' }),
  ar({ id: 'leather-armor', name: 'Leather Armor', weightLb: 10, costGp: 10, armorClassBase: 11, notes: 'Light Armor: AC 11 + Dex modifier.' }),
  ar({ id: 'studded-leather', name: 'Studded Leather Armor', weightLb: 13, costGp: 45, armorClassBase: 12, notes: 'Light Armor: AC 12 + Dex modifier.' }),
  // Medium Armor
  ar({ id: 'hide-armor', name: 'Hide Armor', weightLb: 12, costGp: 10, armorClassBase: 12, notes: 'Medium Armor: AC 12 + Dex modifier (max 2).' }),
  ar({ id: 'chain-shirt', name: 'Chain Shirt', weightLb: 20, costGp: 50, armorClassBase: 13, notes: 'Medium Armor: AC 13 + Dex modifier (max 2).' }),
  ar({ id: 'scale-mail', name: 'Scale Mail', weightLb: 45, costGp: 50, armorClassBase: 14, notes: 'Medium Armor: AC 14 + Dex modifier (max 2, Disadvantage on Stealth).' }),
  ar({ id: 'breastplate', name: 'Breastplate', weightLb: 20, costGp: 400, armorClassBase: 14, notes: 'Medium Armor: AC 14 + Dex modifier (max 2).' }),
  ar({ id: 'half-plate', name: 'Half Plate Armor', weightLb: 40, costGp: 750, armorClassBase: 15, notes: 'Medium Armor: AC 15 + Dex modifier (max 2, Disadvantage on Stealth).' }),
  // Heavy Armor
  ar({ id: 'ring-mail', name: 'Ring Mail', weightLb: 40, costGp: 30, armorClassBase: 14, notes: 'Heavy Armor: AC 14 (Disadvantage on Stealth).' }),
  ar({ id: 'chain-mail', name: 'Chain Mail', weightLb: 55, costGp: 75, armorClassBase: 16, notes: 'Heavy Armor: AC 16 (Str 13 required, Disadvantage on Stealth).' }),
  ar({ id: 'splint-armor', name: 'Splint Armor', weightLb: 60, costGp: 200, armorClassBase: 17, notes: 'Heavy Armor: AC 17 (Str 15 required, Disadvantage on Stealth).' }),
  ar({ id: 'plate-armor', name: 'Plate Armor', weightLb: 65, costGp: 1500, armorClassBase: 18, notes: 'Heavy Armor: AC 18 (Str 15 required, Disadvantage on Stealth).' }),
  // Shield
  ar({ id: 'shield', name: 'Shield', kind: 'shield', weightLb: 6, costGp: 10, armorClassBase: 2, notes: 'Increases AC by +2 while wielded.' }),
];
