import {
  BackgroundAuthorFields,
  ClassAuthorFields,
  FeatAuthorFields,
  SpeciesAuthorFields,
  SubclassAuthorFields,
  type BackgroundDraft,
  type ClassDraft,
  type SpeciesDraft,
} from '@/features/homebrew/forms/CharacterOptionAuthorFields';
import type { GrantChoiceValue } from '@/features/homebrew/forms/GrantChoiceEditor';
import {
  ItemAuthorFields,
  SpellAuthorFields,
  type ItemDraft,
  type SpellDraft,
} from '@/features/homebrew/forms/SpellItemAuthorFields';
import { TraitAuthorFields, type TraitDraft } from '@/features/homebrew/forms/TraitAuthorFields';
import type {
  FeatCategory,
  HomebrewEntryKind,
  LevelFeature,
  Modifier,
  SpeciesTraitDetail,
} from '@/types';

export interface WorkshopCategoryFieldsProps {
  kind: HomebrewEntryKind;
  spellDraft: SpellDraft;
  onSpellChange: (next: SpellDraft) => void;
  itemDraft: ItemDraft;
  onItemChange: (next: ItemDraft) => void;
  featCategory: FeatCategory;
  featGrants: GrantChoiceValue;
  onFeatCategoryChange: (next: FeatCategory) => void;
  onFeatGrantsChange: (next: GrantChoiceValue) => void;
  speciesDraft: SpeciesDraft;
  savedTraits: SpeciesTraitDetail[];
  onSpeciesChange: (next: SpeciesDraft) => void;
  traitDraft: TraitDraft;
  liveModifiers: Modifier[];
  onTraitChange: (next: TraitDraft) => void;
  backgroundDraft: BackgroundDraft;
  onBackgroundChange: (next: BackgroundDraft) => void;
  classDraft: ClassDraft;
  onClassChange: (next: ClassDraft) => void;
  parentClassId: string;
  subclassFeatures: LevelFeature[];
  onParentClassChange: (next: string) => void;
  onSubclassFeaturesChange: (next: LevelFeature[]) => void;
}

export function WorkshopCategoryFields({
  kind,
  spellDraft,
  onSpellChange,
  itemDraft,
  onItemChange,
  featCategory,
  featGrants,
  onFeatCategoryChange,
  onFeatGrantsChange,
  speciesDraft,
  savedTraits,
  onSpeciesChange,
  traitDraft,
  liveModifiers,
  onTraitChange,
  backgroundDraft,
  onBackgroundChange,
  classDraft,
  onClassChange,
  parentClassId,
  subclassFeatures,
  onParentClassChange,
  onSubclassFeaturesChange,
}: WorkshopCategoryFieldsProps) {
  switch (kind) {
    case 'spell':
      return <SpellAuthorFields draft={spellDraft} onChange={onSpellChange} />;
    case 'item':
      return <ItemAuthorFields draft={itemDraft} onChange={onItemChange} />;
    case 'feat':
      return (
        <FeatAuthorFields
          category={featCategory}
          grants={featGrants}
          onChange={onFeatCategoryChange}
          onGrantsChange={onFeatGrantsChange}
        />
      );
    case 'species':
      return (
        <SpeciesAuthorFields
          draft={speciesDraft}
          savedTraits={savedTraits}
          onChange={onSpeciesChange}
        />
      );
    case 'trait':
      return (
        <TraitAuthorFields
          draft={traitDraft}
          liveModifiers={liveModifiers}
          onChange={onTraitChange}
        />
      );
    case 'background':
      return <BackgroundAuthorFields draft={backgroundDraft} onChange={onBackgroundChange} />;
    case 'class':
      return <ClassAuthorFields draft={classDraft} onChange={onClassChange} />;
    case 'subclass':
      return (
        <SubclassAuthorFields
          parentClassId={parentClassId}
          featuresByLevel={subclassFeatures}
          onChange={onParentClassChange}
          onFeaturesChange={onSubclassFeaturesChange}
        />
      );
  }
}
