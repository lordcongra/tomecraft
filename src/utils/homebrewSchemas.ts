import { z } from 'zod';
import type {
  AbilityKey,
  FeatCategory,
  HomebrewPack,
  Item,
  LevelFeature,
  Modifier,
  ResourceTemplate,
  SpeciesSubTrait,
  SpeciesTraitDetail,
  Spell,
  TraitChoiceGrant,
  TraitResourceGrant,
  TraitSenses,
  TraitSpeeds,
  TraitSpellGrant,
} from '@/types';

export const TraitSpellGrantSchema: z.ZodType<TraitSpellGrant> = z.object({
  spellName: z.string().optional(),
  count: z.number().int().min(1).optional(),
  spellLevel: z.number().int().min(0).max(9).optional(),
  spellList: z.string().optional(),
  schools: z.array(z.string()).optional(),
  unlockLevel: z.number().int().min(1).max(20).optional(),
  castFrequency: z.enum(['1/Long Rest', '1/Short Rest', 'at-will']).optional(),
  abilityRule: z.enum(['int', 'wis', 'cha', 'choice', 'class-tied']).optional(),
  abilitySpellListMap: z
    .object({
      int: z.array(z.string()).optional(),
      wis: z.array(z.string()).optional(),
      cha: z.array(z.string()).optional(),
    })
    .optional(),
  alwaysPrepared: z.boolean().optional(),
});

export const TraitChoiceGrantSchema: z.ZodType<TraitChoiceGrant> = z.object({
  kind: z.enum(['ability', 'skill', 'tool', 'language', 'damage-type', 'spell', 'save-advantage']),
  count: z.number().int().min(1),
  options: z.array(z.string()).optional(),
  proficiencyLevel: z.enum(['proficiency', 'expertise']).optional(),
  notes: z.string().optional(),
});

export const TraitResourceGrantSchema: z.ZodType<TraitResourceGrant> = z.object({
  usesFormula: z.enum(['1', 'pb', '2x-pb', 'ability-mod']),
  recharge: z.enum(['short', 'long']),
  ability: z.enum(['str', 'dex', 'con', 'int', 'wis', 'cha']).optional(),
});

export const TraitSensesSchema: z.ZodType<TraitSenses> = z.object({
  darkvision: z.number().int().min(0).optional(),
  blindsight: z.number().int().min(0).optional(),
  tremorsense: z.number().int().min(0).optional(),
});

export const TraitSpeedsSchema: z.ZodType<TraitSpeeds> = z.object({
  fly: z.number().int().min(0).optional(),
  swim: z.number().int().min(0).optional(),
  climb: z.number().int().min(0).optional(),
  walkDelta: z.number().int().optional(),
});

const ActionEconomySchema = z.enum(['action', 'bonus-action', 'reaction', 'free', 'minute', 'hour']);

export const LevelFeatureSchema: z.ZodType<LevelFeature> = z.object({
  level: z.number().int().min(1).max(20),
  name: z.string().min(1),
  description: z.string(),
  spellGrants: z.array(TraitSpellGrantSchema).optional(),
  choices: z.array(TraitChoiceGrantSchema).optional(),
});

interface HomebrewPackSchemaDeps {
  AbilityKeySchema: z.ZodType<AbilityKey>;
  FeatCategorySchema: z.ZodType<FeatCategory>;
  ModifierSchema: z.ZodType<Modifier>;
  ResourceTemplateSchema: z.ZodType<ResourceTemplate>;
  ItemSchema: z.ZodType<Item>;
  SpellSchema: z.ZodType<Spell>;
}

/**
 * Build the Zod schema for validating HomebrewPack payloads, including
 * grant/choice definitions on feats, backgrounds, and class/subclass features.
 */
export function createHomebrewPackSchema(deps: HomebrewPackSchemaDeps): z.ZodType<HomebrewPack> {
  const {
    AbilityKeySchema,
    FeatCategorySchema,
    ModifierSchema,
    ResourceTemplateSchema,
    ItemSchema,
    SpellSchema,
  } = deps;

  const SpeciesSubTraitSchema: z.ZodType<SpeciesSubTrait> = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    modifiers: z.array(ModifierSchema),
    actionEconomy: ActionEconomySchema.optional(),
    unlockAtRank: z.number().int().min(1).optional(),
    grantedSpells: z.array(z.string()).optional(),
    spellGrants: z.array(TraitSpellGrantSchema).optional(),
    choices: z.array(TraitChoiceGrantSchema).optional(),
    resource: TraitResourceGrantSchema.optional(),
    senses: TraitSensesSchema.optional(),
    speeds: TraitSpeedsSchema.optional(),
  });

  const SpeciesTraitDetailSchema: z.ZodType<SpeciesTraitDetail> = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    category: z.enum(['combat', 'exploration', 'roleplaying', 'general']),
    description: z.string(),
    modifiers: z.array(ModifierSchema),
    subTraits: z.array(SpeciesSubTraitSchema).optional(),
    actionEconomy: ActionEconomySchema.optional(),
    grantedSpells: z.array(z.string()).optional(),
    traitTypeLabel: z.string().optional(),
    spellGrants: z.array(TraitSpellGrantSchema).optional(),
    choices: z.array(TraitChoiceGrantSchema).optional(),
    resource: TraitResourceGrantSchema.optional(),
    creatureTypeOverride: z.string().optional(),
    senses: TraitSensesSchema.optional(),
    speeds: TraitSpeedsSchema.optional(),
    repeatable: z.boolean().optional(),
  });

  return z.object({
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
          spellGrants: z.array(TraitSpellGrantSchema).optional(),
          choices: z.array(TraitChoiceGrantSchema).optional(),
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
          traitDetails: z.array(SpeciesTraitDetailSchema).optional(),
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
          spellGrants: z.array(TraitSpellGrantSchema).optional(),
          choices: z.array(TraitChoiceGrantSchema).optional(),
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
          featuresByLevel: z.array(LevelFeatureSchema).optional(),
        }),
        z.object({
          id: z.string().min(1),
          kind: z.literal('subclass'),
          name: z.string().min(1),
          parentClassId: z.string().min(1),
          description: z.string(),
          modifiers: z.array(ModifierSchema),
          resourceTemplates: z.array(ResourceTemplateSchema).optional(),
          featuresByLevel: z.array(LevelFeatureSchema).optional(),
        }),
        z.object({
          id: z.string().min(1),
          kind: z.literal('trait'),
          name: z.string().min(1),
          trait: SpeciesTraitDetailSchema,
        }),
      ]),
    ),
    createdAt: z.string(),
    updatedAt: z.string(),
  });
}
