import type { Item } from '@/types';
import { wp } from '@/data/equipment/itemHelper';

export const SRD_WEAPONS: readonly Item[] = [
  // Simple Melee Weapons
  wp({ id: 'club', name: 'Club', weightLb: 2, costGp: 0.1, weaponMastery: 'slow', damageDice: '1d4', damageType: 'bludgeoning', notes: 'Simple Melee. Light.' }),
  wp({ id: 'dagger', name: 'Dagger', weightLb: 1, costGp: 2, weaponMastery: 'nick', damageDice: '1d4', damageType: 'piercing', notes: 'Finesse, Light, Thrown (20/60).' }),
  wp({ id: 'greatclub', name: 'Greatclub', weightLb: 10, costGp: 0.2, weaponMastery: 'push', damageDice: '1d8', damageType: 'bludgeoning', notes: 'Simple Melee. Two-Handed.' }),
  wp({ id: 'handaxe', name: 'Handaxe', weightLb: 2, costGp: 5, weaponMastery: 'vex', damageDice: '1d6', damageType: 'slashing', notes: 'Simple Melee. Light, Thrown (20/60).' }),
  wp({ id: 'javelin', name: 'Javelin', weightLb: 2, costGp: 0.5, weaponMastery: 'slow', damageDice: '1d6', damageType: 'piercing', notes: 'Simple Melee. Thrown (30/120).' }),
  wp({ id: 'light-hammer', name: 'Light Hammer', weightLb: 2, costGp: 2, weaponMastery: 'nick', damageDice: '1d4', damageType: 'bludgeoning', notes: 'Simple Melee. Light, Thrown (20/60).' }),
  wp({ id: 'mace', name: 'Mace', weightLb: 4, costGp: 5, weaponMastery: 'sap', damageDice: '1d6', damageType: 'bludgeoning', notes: 'Simple Melee.' }),
  wp({ id: 'quarterstaff', name: 'Quarterstaff', weightLb: 4, costGp: 0.2, weaponMastery: 'topple', damageDice: '1d6', damageType: 'bludgeoning', notes: 'Simple Melee. Versatile (1d8).' }),
  wp({ id: 'sickle', name: 'Sickle', weightLb: 2, costGp: 1, weaponMastery: 'nick', damageDice: '1d4', damageType: 'slashing', notes: 'Simple Melee. Light.' }),
  wp({ id: 'spear', name: 'Spear', weightLb: 3, costGp: 1, weaponMastery: 'sap', damageDice: '1d6', damageType: 'piercing', notes: 'Simple Melee. Thrown (20/60), Versatile (1d8).' }),
  // Simple Ranged Weapons
  wp({ id: 'dart', name: 'Dart', weightLb: 0.25, costGp: 0.05, weaponMastery: 'vex', damageDice: '1d4', damageType: 'piercing', notes: 'Simple Ranged. Finesse, Thrown (20/60).' }),
  wp({ id: 'light-crossbow', name: 'Light Crossbow', weightLb: 5, costGp: 25, weaponMastery: 'slow', damageDice: '1d8', damageType: 'piercing', notes: 'Simple Ranged. Ammunition (80/320), Loading, Two-Handed.' }),
  wp({ id: 'shortbow', name: 'Shortbow', weightLb: 2, costGp: 25, weaponMastery: 'vex', damageDice: '1d6', damageType: 'piercing', notes: 'Simple Ranged. Ammunition (80/320), Two-Handed.' }),
  wp({ id: 'sling', name: 'Sling', weightLb: 0, costGp: 0.1, weaponMastery: 'slow', damageDice: '1d4', damageType: 'bludgeoning', notes: 'Simple Ranged. Ammunition (30/120).' }),
  // Martial Melee Weapons
  wp({ id: 'battleaxe', name: 'Battleaxe', weightLb: 4, costGp: 10, weaponMastery: 'topple', damageDice: '1d8', damageType: 'slashing', notes: 'Martial Melee. Versatile (1d10).' }),
  wp({ id: 'flail', name: 'Flail', weightLb: 2, costGp: 10, weaponMastery: 'sap', damageDice: '1d8', damageType: 'bludgeoning', notes: 'Martial Melee.' }),
  wp({ id: 'glaive', name: 'Glaive', weightLb: 6, costGp: 20, weaponMastery: 'graze', damageDice: '1d10', damageType: 'slashing', notes: 'Martial Melee. Heavy, Reach, Two-Handed.' }),
  wp({ id: 'greataxe', name: 'Greataxe', weightLb: 7, costGp: 30, weaponMastery: 'cleave', damageDice: '1d12', damageType: 'slashing', notes: 'Martial Melee. Heavy, Two-Handed.' }),
  wp({ id: 'greatsword', name: 'Greatsword', weightLb: 6, costGp: 50, weaponMastery: 'graze', damageDice: '2d6', damageType: 'slashing', notes: 'Heavy, Two-Handed.' }),
  wp({ id: 'halberd', name: 'Halberd', weightLb: 6, costGp: 20, weaponMastery: 'cleave', damageDice: '1d10', damageType: 'slashing', notes: 'Martial Melee. Heavy, Reach, Two-Handed.' }),
  wp({ id: 'lance', name: 'Lance', weightLb: 6, costGp: 10, weaponMastery: 'topple', damageDice: '1d10', damageType: 'piercing', notes: 'Martial Melee. Heavy, Reach, Two-Handed (unless mounted).' }),
  wp({ id: 'longsword', name: 'Longsword', weightLb: 3, costGp: 15, weaponMastery: 'sap', damageDice: '1d8', damageType: 'slashing', notes: 'Versatile (1d10).' }),
  wp({ id: 'maul', name: 'Maul', weightLb: 10, costGp: 10, weaponMastery: 'topple', damageDice: '2d6', damageType: 'bludgeoning', notes: 'Martial Melee. Heavy, Two-Handed.' }),
  wp({ id: 'morningstar', name: 'Morningstar', weightLb: 4, costGp: 15, weaponMastery: 'sap', damageDice: '1d8', damageType: 'piercing', notes: 'Martial Melee.' }),
  wp({ id: 'pike', name: 'Pike', weightLb: 18, costGp: 5, weaponMastery: 'push', damageDice: '1d10', damageType: 'piercing', notes: 'Martial Melee. Heavy, Reach, Two-Handed.' }),
  wp({ id: 'rapier', name: 'Rapier', weightLb: 2, costGp: 25, weaponMastery: 'vex', damageDice: '1d8', damageType: 'piercing', notes: 'Finesse.' }),
  wp({ id: 'scimitar', name: 'Scimitar', weightLb: 3, costGp: 25, weaponMastery: 'nick', damageDice: '1d6', damageType: 'slashing', notes: 'Martial Melee. Finesse, Light.' }),
  wp({ id: 'shortsword', name: 'Shortsword', weightLb: 2, costGp: 10, weaponMastery: 'vex', damageDice: '1d6', damageType: 'piercing', notes: 'Martial Melee. Finesse, Light.' }),
  wp({ id: 'trident', name: 'Trident', weightLb: 4, costGp: 5, weaponMastery: 'topple', damageDice: '1d8', damageType: 'piercing', notes: 'Martial Melee. Thrown (20/60), Versatile (1d10).' }),
  wp({ id: 'war-pick', name: 'War Pick', weightLb: 2, costGp: 5, weaponMastery: 'sap', damageDice: '1d8', damageType: 'piercing', notes: 'Martial Melee. Versatile (1d10).' }),
  wp({ id: 'warhammer', name: 'Warhammer', weightLb: 5, costGp: 15, weaponMastery: 'push', damageDice: '1d8', damageType: 'bludgeoning', notes: 'Martial Melee. Versatile (1d10).' }),
  wp({ id: 'whip', name: 'Whip', weightLb: 3, costGp: 2, weaponMastery: 'slow', damageDice: '1d4', damageType: 'slashing', notes: 'Martial Melee. Finesse, Reach.' }),
  // Martial Ranged Weapons
  wp({ id: 'blowgun', name: 'Blowgun', weightLb: 1, costGp: 10, weaponMastery: 'vex', damageDice: '1', damageType: 'piercing', notes: 'Martial Ranged. Ammunition (25/100), Loading.' }),
  wp({ id: 'hand-crossbow', name: 'Hand Crossbow', weightLb: 3, costGp: 75, weaponMastery: 'vex', damageDice: '1d6', damageType: 'piercing', notes: 'Martial Ranged. Ammunition (30/120), Light, Loading.' }),
  wp({ id: 'heavy-crossbow', name: 'Heavy Crossbow', weightLb: 18, costGp: 50, weaponMastery: 'push', damageDice: '1d10', damageType: 'piercing', notes: 'Martial Ranged. Ammunition (100/400), Heavy, Loading, Two-Handed.' }),
  wp({ id: 'longbow', name: 'Longbow', weightLb: 2, costGp: 50, weaponMastery: 'slow', damageDice: '1d8', damageType: 'piercing', notes: 'Ammunition (150/600), Heavy, Two-Handed.' }),
  wp({ id: 'musket', name: 'Musket', weightLb: 10, costGp: 500, weaponMastery: 'slow', damageDice: '1d12', damageType: 'piercing', notes: 'Martial Ranged. Ammunition (40/120), Loading, Two-Handed.' }),
  wp({ id: 'pistol', name: 'Pistol', weightLb: 3, costGp: 250, weaponMastery: 'vex', damageDice: '1d10', damageType: 'piercing', notes: 'Martial Ranged. Ammunition (30/90), Loading.' }),
];
