import type { Item } from '@/types';
import { gr } from '@/data/equipment/itemHelper';

export const SRD_GEAR: readonly Item[] = [
  // Wondrous
  gr({
    id: 'cloak-of-protection',
    name: 'Cloak of Protection',
    kind: 'wondrous',
    weightLb: 1,
    costGp: 400,
    requiresAttunement: true,
    modifiers: [
      { id: 'cloak-ac', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'ac', value: 1, stacking: 'stack' },
      { id: 'cloak-save-str', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'save.str', value: 1, stacking: 'stack' },
      { id: 'cloak-save-dex', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'save.dex', value: 1, stacking: 'stack' },
      { id: 'cloak-save-con', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'save.con', value: 1, stacking: 'stack' },
      { id: 'cloak-save-int', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'save.int', value: 1, stacking: 'stack' },
      { id: 'cloak-save-wis', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'save.wis', value: 1, stacking: 'stack' },
      { id: 'cloak-save-cha', sourceId: 'cloak-of-protection', sourceLabel: 'Cloak of Protection', target: 'save.cha', value: 1, stacking: 'stack' },
    ],
    notes: '+1 bonus to AC and saving throws while attuned.',
  }),
  // Consumables & Ammunition
  gr({ id: 'potion-of-healing', name: 'Potion of Healing', kind: 'consumable', weightLb: 0.5, costGp: 50, notes: 'Bonus Action: regain 2d4 + 2 Hit Points.' }),
  gr({ id: 'potion-of-greater-healing', name: 'Potion of Greater Healing', kind: 'consumable', weightLb: 0.5, costGp: 150, notes: 'Bonus Action: regain 4d4 + 4 Hit Points.' }),
  gr({ id: 'antitoxin', name: 'Antitoxin', kind: 'consumable', weightLb: 0, costGp: 50, notes: 'Bonus Action: Advantage on saving throws to avoid or end the Poisoned condition for 1 hour.' }),
  gr({ id: 'alchemists-fire', name: "Alchemist's Fire", kind: 'consumable', weightLb: 1, costGp: 50, notes: 'Action: throw up to 20 ft; target takes 1d4 fire damage at the start of its turns until extinguished.' }),
  gr({ id: 'oil-flask', name: 'Oil (Flask)', kind: 'consumable', weightLb: 1, costGp: 0.1, notes: 'Splash or pour; deals 5 extra fire damage if ignited.' }),
  gr({ id: 'rations', name: 'Rations (1 day)', kind: 'consumable', weightLb: 2, costGp: 0.5, notes: 'Dry foods suitable for extended travel.' }),
  gr({ id: 'arrows-20', name: 'Arrows (20)', kind: 'consumable', quantity: 20, weightLb: 1, costGp: 1, notes: 'Ammunition for bows.' }),
  gr({ id: 'bolts-20', name: 'Crossbow Bolts (20)', kind: 'consumable', quantity: 20, weightLb: 1.5, costGp: 1, notes: 'Ammunition for crossbows.' }),
  gr({ id: 'torch', name: 'Torch', kind: 'consumable', weightLb: 1, costGp: 0.01, notes: 'Burns for 1 hour, shedding bright light in a 20-foot radius and dim light for 20 feet.' }),
  // Adventuring Gear & Spellcasting Focuses
  gr({ id: 'arcane-focus', name: 'Arcane Focus (Crystal)', kind: 'gear', weightLb: 1, costGp: 10, notes: 'Spellcasting focus for Sorcerers, Warlocks, and Wizards.' }),
  gr({ id: 'druidic-focus', name: 'Druidic Focus (Sprig of Mistletoe)', kind: 'gear', weightLb: 0, costGp: 1, notes: 'Spellcasting focus for Druids and Rangers.' }),
  gr({ id: 'holy-symbol', name: 'Holy Symbol (Amulet)', kind: 'gear', weightLb: 1, costGp: 5, notes: 'Spellcasting focus for Clerics and Paladins.' }),
  gr({ id: 'component-pouch', name: 'Component Pouch', kind: 'gear', weightLb: 2, costGp: 25, notes: 'Watertight belt pouch holding material components without a stated cost.' }),
  gr({ id: 'spellbook', name: 'Spellbook', kind: 'gear', weightLb: 3, costGp: 50, notes: 'Leather-bound tome with 100 blank vellum pages for Wizard spells.' }),
  gr({ id: 'backpack', name: 'Backpack', kind: 'gear', weightLb: 5, costGp: 2, notes: 'Holds up to 1 cubic foot or 30 lb of gear.' }),
  gr({ id: 'bedroll', name: 'Bedroll', kind: 'gear', weightLb: 7, costGp: 1, notes: 'Provides basic warmth and comfort during a Long Rest.' }),
  gr({ id: 'crowbar', name: 'Crowbar', kind: 'gear', weightLb: 5, costGp: 2, notes: 'Grants Advantage on Strength checks where leverage can be applied.' }),
  gr({ id: 'grappling-hook', name: 'Grappling Hook', kind: 'gear', weightLb: 4, costGp: 2, notes: 'Iron hook for securing a rope.' }),
  gr({ id: 'healers-kit', name: "Healer's Kit", kind: 'gear', quantity: 10, weightLb: 3, costGp: 5, notes: '10 uses. Action: stabilize a creature at 0 HP without a Medicine check.' }),
  gr({ id: 'lantern-hooded', name: 'Lantern, Hooded', kind: 'gear', weightLb: 2, costGp: 5, notes: 'Sheds bright light in a 30-foot radius and dim light for 30 feet for 6 hours per pint of oil.' }),
  gr({ id: 'rope-hemp', name: 'Rope (50 feet)', kind: 'gear', weightLb: 5, costGp: 1, notes: '50-foot coil of hempen rope (AC 11, 2 HP, DC 17 Str to burst).' }),
  gr({ id: 'tinderbox', name: 'Tinderbox', kind: 'gear', weightLb: 1, costGp: 0.5, notes: 'Bonus Action to light a candle, torch, or campfire.' }),
  gr({ id: 'waterskin', name: 'Waterskin', kind: 'gear', weightLb: 5, costGp: 0.2, notes: 'Holds 4 pints of liquid when full.' }),
  // Equipment Packs
  gr({ id: 'burglars-pack', name: "Burglar's Pack", kind: 'gear', weightLb: 42, costGp: 16, notes: 'Backpack, ball bearings, bell, candles, crowbar, hooded lantern, oil, rations, rope, tinderbox, waterskin.' }),
  gr({ id: 'dungeoneers-pack', name: "Dungeoneer's Pack", kind: 'gear', weightLb: 55, costGp: 12, notes: 'Backpack, caltrops, crowbar, oil, rations, rope, tinderbox, torches, waterskin.' }),
  gr({ id: 'explorers-pack', name: "Explorer's Pack", kind: 'gear', weightLb: 55, costGp: 10, notes: 'Backpack, bedroll, oil, rations, rope, tinderbox, torches, waterskin.' }),
  gr({ id: 'priests-pack', name: "Priest's Pack", kind: 'gear', weightLb: 29, costGp: 33, notes: 'Backpack, blanket, holy water, lamp, rations, robe, tinderbox.' }),
  gr({ id: 'scholars-pack', name: "Scholar's Pack", kind: 'gear', weightLb: 22, costGp: 40, notes: 'Backpack, book of lore, ink, ink pen, lamp, oil, parchment, tinderbox.' }),
  // Tools
  gr({ id: 'thieves-tools', name: "Thieves' Tools", kind: 'tool', weightLb: 1, costGp: 25, notes: 'Pick locks (DC 15 Sleight of Hand) and disarm traps.' }),
  gr({ id: 'herbalism-kit', name: 'Herbalism Kit', kind: 'tool', weightLb: 3, costGp: 5, notes: 'Identify plants and craft Antitoxin and Potions of Healing.' }),
  gr({ id: 'alchemists-supplies', name: "Alchemist's Supplies", kind: 'tool', weightLb: 8, costGp: 50, notes: 'Identify substances, start fires, and craft alchemical items.' }),
  gr({ id: 'smiths-tools', name: "Smith's Tools", kind: 'tool', weightLb: 8, costGp: 20, notes: 'Forge and repair metal armor, weapons, and hardware.' }),
  gr({ id: 'disguise-kit', name: 'Disguise Kit', kind: 'tool', weightLb: 3, costGp: 25, notes: 'Apply makeup and props to alter appearance.' }),
];
