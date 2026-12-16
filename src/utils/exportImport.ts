import { z } from 'zod';
import type { Character, HomebrewPack } from '@/types';

const AbilityKeySchema = z.enum(['str', 'dex', 'con', 'int', 'wis', 'cha']);
const WeaponMasterySchema = z.enum([
  'cleave',
  'graze',
  'nick',
  'push',
  'sap',
  'slow',
  'topple',
  'vex',
]);
const FeatCategorySchema = z.enum(['origin', 'general', 'fighting-style', 'epic-boon']);
const ActionEconomySchema = z.enum([
  'action',
  'bonus-action',
  'reaction',
  'free',
  'minute',
  'hour',
]);
const ExhaustionLevelSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);

const StackingRuleSchema = z.enum(['stack', 'highest', 'override', 'advantage', 'disadvantage']);

const StatTargetSchema = z.custom<Character['customModifiers'][number]['target']>((val) => {
  if (typeof val !== 'string') return false;
  return (
    val.startsWith('ability.') ||
    val.startsWith('save.') ||
    val.startsWith('skill.') ||
    [
      'ac',
      'maxHp',
      'initiative',
      'speed.walk',
      'speed.fly',
      'speed.swim',
      'speed.climb',
      'proficiencyBonus',
      'spellSaveDc',
      'spellAttackBonus',
      'attackBonus',
      'damageBonus',
    ].includes(val)
  );
}, 'Invalid StatTarget');

const ConditionPredicateSchema = z.object({
  kind: z.enum([
    'always',
    'equipped',
    'attuned',
    'unarmored',
    'armored',
    'shield-equipped',
    'condition-active',
    'concentrating',
    'min-level',
  ]),
  value: z.union([z.string(), z.number(), z.boolean()]).optional(),
});

export const ModifierSchema = z.object({
  id: z.string().min(1),
  sourceId: z.string().min(1),
  sourceLabel: z.string().min(1),
  target: StatTargetSchema,
  value: z.number().finite(),
  stacking: StackingRuleSchema,
  condition: ConditionPredicateSchema.optional(),
  notes: z.string().optional(),
});

const ResourceTemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  max: z.number().int().min(0),
  resetOn: z.enum(['short-rest', 'long-rest', 'dawn', 'initiative', 'manual']),
  sourceLabel: z.string().optional(),
});

const ResourcePoolSchema = ResourceTemplateSchema.extend({
  current: z.number().int().min(0),
});

const SpellSlotPoolSchema = z.object({
  level: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
  ]),
  current: z.number().int().min(0),
  max: z.number().int().min(0),
  resetOn: z.enum(['short-rest', 'long-rest']),
  isPactMagic: z.boolean().optional(),
});

export const ItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['weapon', 'armor', 'shield', 'wondrous', 'consumable', 'tool', 'gear']),
  quantity: z.number().int().min(0),
  weightLb: z.number().min(0),
  costGp: z.number().min(0).optional(),
  equipped: z.boolean(),
  requiresAttunement: z.boolean(),
  attuned: z.boolean(),
  weaponMastery: WeaponMasterySchema.optional(),
  damageDice: z.string().optional(),
  damageType: z.string().optional(),
  armorClassBase: z.number().int().optional(),
  modifiers: z.array(ModifierSchema),
  notes: z.string().optional(),
});

export const SpellSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  level: z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
  ]),
  school: z.string().min(1),
  castingTime: ActionEconomySchema,
  range: z.string(),
  components: z.object({
    verbal: z.boolean(),
    somatic: z.boolean(),
    material: z.string().optional(),
  }),
  duration: z.string(),
  concentration: z.boolean(),
  ritual: z.boolean(),
  prepared: z.boolean(),
  alwaysPrepared: z.boolean().optional(),
  description: z.string(),
  higherLevels: z.string().optional(),
  classes: z.array(z.string()).optional(),
});

const AbilityRecordSchema = z.object({
  str: z.number().int(),
  dex: z.number().int(),
  con: z.number().int(),
  int: z.number().int(),
  wis: z.number().int(),
  cha: z.number().int(),
});

const DeathSaveCountSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const HexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const CharacterSchema: z.ZodType<Character> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  species: z.string(),
  background: z.string(),
  theme: z
    .object({
      primary: HexColorSchema.optional(),
      secondary: HexColorSchema.optional(),
    })
    .optional(),
  classes: z.array(
    z.object({
      classId: z.string().min(1),
      className: z.string().min(1),
      subclassId: z.string().optional(),
      subclassName: z.string().optional(),
      level: z.number().int().min(1).max(20),
      hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
      hitDiceUsed: z.number().int().min(0),
    }),
  ),
  baseAbilities: AbilityRecordSchema,
  abilityBonuses: AbilityRecordSchema,
  hp: z.object({
    current: z.number().int(),
    max: z.number().int().min(1),
    temp: z.number().int().min(0),
  }),
  deathSaves: z.object({
    successes: DeathSaveCountSchema,
    failures: DeathSaveCountSchema,
  }),
  heroicInspiration: z.boolean(),
  exhaustion: ExhaustionLevelSchema,
  conditions: z.array(z.string()),
  concentratingOn: z.string().optional(),
  proficientSkills: z.array(z.string()),
  expertiseSkills: z.array(z.string()),
  savingThrowProficiencies: z.array(AbilityKeySchema),
  weaponMasteries: z.array(WeaponMasterySchema),
  feats: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      category: FeatCategorySchema,
      sourceLabel: z.string(),
      modifiers: z.array(ModifierSchema),
      notes: z.string().optional(),
    }),
  ),
  resources: z.array(ResourcePoolSchema),
  spellSlots: z.array(SpellSlotPoolSchema),
  spellSlotsManualOverride: z.boolean().optional(),
  spells: z.array(SpellSchema),
  inventory: z.array(ItemSchema),
  currency: z.object({
    cp: z.number().int().min(0),
    sp: z.number().int().min(0),
    ep: z.number().int().min(0),
    gp: z.number().int().min(0),
    pp: z.number().int().min(0),
  }),
  customModifiers: z.array(ModifierSchema),
  resolvedChoices: z.record(z.string(), z.array(z.string())).optional(),
  notes: z.string(),
  updatedAt: z.string(),
});

export const HomebrewPackSchema: z.ZodType<HomebrewPack> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  version: z.string().min(1),
  author: z.string(),
  ruleset: z.enum(['2024', '2014-adapted']),
  entries: z.array(
    z.discriminatedUnion('kind', [
      z.object({
        id: z.string().min(1),
        kind: z.literal('feat'),
        name: z.string().min(1),
        category: FeatCategorySchema.optional(),
        description: z.string(),
        modifiers: z.array(ModifierSchema),
      }),
      z.object({
        id: z.string().min(1),
        kind: z.literal('item'),
        name: z.string().min(1),
        item: ItemSchema,
      }),
      z.object({
        id: z.string().min(1),
        kind: z.literal('spell'),
        name: z.string().min(1),
        spell: SpellSchema,
      }),
      z.object({
        id: z.string().min(1),
        kind: z.literal('species'),
        name: z.string().min(1),
        creatureType: z.string().optional(),
        speed: z.number().int().min(0),
        size: z.enum(['Small', 'Medium', 'Small or Medium']),
        darkvision: z.number().int().min(0).optional(),
        traits: z.array(z.string()),
        traitDetails: z
          .array(
            z.object({
              id: z.string().min(1),
              name: z.string().min(1),
              category: z.enum(['combat', 'exploration', 'roleplaying', 'general']),
              description: z.string(),
              modifiers: z.array(ModifierSchema),
            }),
          )
          .optional(),
        description: z.string().optional(),
        modifiers: z.array(ModifierSchema),
      }),
      z.object({
        id: z.string().min(1),
        kind: z.literal('background'),
        name: z.string().min(1),
        abilityOptions: z.array(AbilityKeySchema),
        originFeatId: z.string().optional(),
        originFeatName: z.string(),
        skillProficiencies: z.array(z.string()),
        toolProficiency: z.string().optional(),
        description: z.string().optional(),
        modifiers: z.array(ModifierSchema),
      }),
      z.object({
        id: z.string().min(1),
        kind: z.literal('class'),
        name: z.string().min(1),
        hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
        savingThrows: z.tuple([AbilityKeySchema, AbilityKeySchema]),
        primaryAbilities: z.array(AbilityKeySchema),
        spellcastingAbility: AbilityKeySchema.optional(),
        weaponMasteryCount: z.number().int().min(0).optional(),
        resourceTemplates: z.array(ResourceTemplateSchema),
        description: z.string().optional(),
      }),
      z.object({
        id: z.string().min(1),
        kind: z.literal('subclass'),
        name: z.string().min(1),
        parentClassId: z.string().min(1),
        description: z.string(),
        modifiers: z.array(ModifierSchema),
        resourceTemplates: z.array(ResourceTemplateSchema).optional(),
      }),
    ]),
  ),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ParseResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function serializeCharacter(character: Character): string {
  const validated = CharacterSchema.parse(character);
  return JSON.stringify(validated, null, 2);
}

export function deserializeCharacter(json: string): ParseResult<Character> {
  try {
    const raw: unknown = JSON.parse(json);
    const parsed = CharacterSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
    }
    return { ok: true, data: parsed.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

export function serializeHomebrewPack(pack: HomebrewPack): string {
  const validated = HomebrewPackSchema.parse(pack);
  return JSON.stringify(validated, null, 2);
}

export function deserializeHomebrewPack(json: string): ParseResult<HomebrewPack> {
  try {
    const raw: unknown = JSON.parse(json);
    const parsed = HomebrewPackSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
    }
    return { ok: true, data: parsed.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

/**
 * Merge an incoming HomebrewPack into an existing pack by entry ID.
 * Existing entries not present in incoming are preserved; matching IDs are replaced.
 */
export function mergeHomebrewPacks(existing: HomebrewPack, incoming: HomebrewPack): HomebrewPack {
  const incomingById = new Map(incoming.entries.map((entry) => [entry.id, entry]));
  const mergedEntries = existing.entries.map((entry) => incomingById.get(entry.id) ?? entry);
  const existingIds = new Set(existing.entries.map((entry) => entry.id));

  for (const entry of incoming.entries) {
    if (!existingIds.has(entry.id)) {
      mergedEntries.push(entry);
    }
  }

  return {
    ...existing,
    name: incoming.name,
    version: incoming.version,
    author: incoming.author,
    ruleset: incoming.ruleset,
    entries: mergedEntries,
    updatedAt: new Date().toISOString(),
  };
}
