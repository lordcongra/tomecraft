import type { WeaponMastery } from '@/types';

export interface SrdWeaponMastery {
  id: WeaponMastery;
  name: string;
  trigger: string;
  summary: string;
  exampleWeapons: string[];
}

export const SRD_WEAPON_MASTERIES: readonly SrdWeaponMastery[] = [
  {
    id: 'cleave',
    name: 'Cleave',
    trigger: 'On melee hit',
    summary:
      'Once per turn when you hit a creature with a melee attack, make an extra melee attack against a second creature within 5 feet of the first (no ability modifier to damage unless negative).',
    exampleWeapons: ['Greataxe', 'Halberd'],
  },
  {
    id: 'graze',
    name: 'Graze',
    trigger: 'On miss',
    summary:
      'If your attack roll misses a creature, you still deal damage equal to the ability modifier used to make the attack roll.',
    exampleWeapons: ['Glaive', 'Greatsword'],
  },
  {
    id: 'nick',
    name: 'Nick',
    trigger: 'Light property attack',
    summary:
      'When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action (once per turn).',
    exampleWeapons: ['Dagger', 'Light Hammer', 'Scimitar', 'Sickle'],
  },
  {
    id: 'push',
    name: 'Push',
    trigger: 'On hit',
    summary:
      'If you hit a Large or smaller creature, you can push it up to 10 feet straight away from you.',
    exampleWeapons: ['Greatclub', 'Heavy Crossbow', 'Pike', 'Warhammer'],
  },
  {
    id: 'sap',
    name: 'Sap',
    trigger: 'On hit',
    summary:
      'If you hit a creature, it has Disadvantage on its next attack roll before the start of your next turn.',
    exampleWeapons: ['Flail', 'Longsword', 'Mace', 'Morningstar', 'Spear', 'War Pick'],
  },
  {
    id: 'slow',
    name: 'Slow',
    trigger: 'On hit + damage',
    summary:
      'If you hit a creature and deal damage, its Speed is reduced by 10 feet until the start of your next turn.',
    exampleWeapons: ['Club', 'Javelin', 'Longbow', 'Sling', 'Whip'],
  },
  {
    id: 'topple',
    name: 'Topple',
    trigger: 'On hit',
    summary:
      'If you hit a creature, you can force it to make a Constitution saving throw (DC 8 + ability mod + PB) or fall Prone.',
    exampleWeapons: ['Battleaxe', 'Lance', 'Maul', 'Quarterstaff', 'Trident'],
  },
  {
    id: 'vex',
    name: 'Vex',
    trigger: 'On hit + damage',
    summary:
      'If you hit a creature and deal damage, you have Advantage on your next attack roll against that creature before the end of your next turn.',
    exampleWeapons: ['Dart', 'Handaxe', 'Hand Crossbow', 'Rapier', 'Shortbow', 'Shortsword'],
  },
];

export const SRD_WEAPON_MASTERY_MAP: Record<WeaponMastery, SrdWeaponMastery> = {
  cleave: SRD_WEAPON_MASTERIES[0],
  graze: SRD_WEAPON_MASTERIES[1],
  nick: SRD_WEAPON_MASTERIES[2],
  push: SRD_WEAPON_MASTERIES[3],
  sap: SRD_WEAPON_MASTERIES[4],
  slow: SRD_WEAPON_MASTERIES[5],
  topple: SRD_WEAPON_MASTERIES[6],
  vex: SRD_WEAPON_MASTERIES[7],
};
