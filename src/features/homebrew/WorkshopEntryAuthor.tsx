import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Hammer, Plus, X } from 'lucide-react';
import { Badge, Button, Card, DetailsDisclosure } from '@/components/ui';
import { ModifierBuilder } from '@/features/homebrew/ModifierBuilder';
import { SRD_CLASSES } from '@/data';
import type {
  BackgroundDraft,
  ClassDraft,
  SpeciesDraft,
} from '@/features/homebrew/forms/CharacterOptionAuthorFields';
import type { GrantChoiceValue } from '@/features/homebrew/forms/GrantChoiceEditor';
import { MarkdownImportPanel } from '@/features/homebrew/forms/MarkdownImportPanel';
import type { ItemDraft, SpellDraft } from '@/features/homebrew/forms/SpellItemAuthorFields';
import type { TraitDraft } from '@/features/homebrew/forms/TraitAuthorFields';
import { WorkshopCategoryFields } from '@/features/homebrew/WorkshopCategoryFields';
import type {
  FeatCategory,
  HomebrewEntry,
  HomebrewEntryKind,
  HomebrewPack,
  LevelFeature,
  Modifier,
} from '@/types';
import { buildHomebrewEntry } from '@/features/homebrew/workshopEntryBuilderUtils';
import {
  DEFAULT_BACKGROUND_DRAFT,
  DEFAULT_ITEM_DRAFT,
  DEFAULT_SPECIES_DRAFT,
  DEFAULT_SPELL_DRAFT,
  DEFAULT_TRAIT_DRAFT,
  createDefaultClassDraft,
  extractEntryFormState,
  extractEntryModifiers,
  modifiersToShorthand,
} from '@/features/homebrew/workshopEntryLoaderUtils';
import {
  WORKSHOP_CATEGORIES as CATEGORIES,
  buildSpeciesDraftFromMarkdown,
  collectSavedTraits,
  mergeTraitDetails,
  toTraitDetail,
  toTraitDraft,
} from '@/features/homebrew/workshopImportUtils';
import { useHomebrewStore } from '@/store/useHomebrewStore';
import {
  parseSingleTraitMarkdown,
  type ParsedHomebrewMarkdown,
} from '@/utils/homebrewMarkdownParser';

export interface WorkshopEntryAuthorProps {
  activePack: HomebrewPack | null;
  entryToEdit?: { entry: HomebrewEntry; nonce: number } | null;
  onCancelEdit?: () => void;
  onCreateDefaultPack?: () => void;
  onSaveEntry: (packId: string, entry: HomebrewEntry) => void;
}

export function WorkshopEntryAuthor({
  activePack,
  entryToEdit,
  onCancelEdit,
  onCreateDefaultPack,
  onSaveEntry,
}: WorkshopEntryAuthorProps) {
  const [kind, setKind] = useState<HomebrewEntryKind>('spell');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingEntryName, setEditingEntryName] = useState<string | null>(null);
  const [liveModifiers, setLiveModifiers] = useState<Modifier[]>([]);
  const [modifierShorthand, setModifierShorthand] = useState('');

  const [spellDraft, setSpellDraft] = useState<SpellDraft>(DEFAULT_SPELL_DRAFT);
  const [itemDraft, setItemDraft] = useState<ItemDraft>(DEFAULT_ITEM_DRAFT);
  const [featCategory, setFeatCategory] = useState<FeatCategory>('general');
  const [featGrants, setFeatGrants] = useState<GrantChoiceValue>({ spellGrants: [], choices: [] });
  const [speciesDraft, setSpeciesDraft] = useState<SpeciesDraft>(DEFAULT_SPECIES_DRAFT);
  const [backgroundDraft, setBackgroundDraft] = useState<BackgroundDraft>(DEFAULT_BACKGROUND_DRAFT);
  const [classDraft, setClassDraft] = useState<ClassDraft>(createDefaultClassDraft);
  const [parentClassId, setParentClassId] = useState(SRD_CLASSES[0]?.id ?? 'fighter');
  const [subclassFeatures, setSubclassFeatures] = useState<LevelFeature[]>([]);
  const [traitDraft, setTraitDraft] = useState<TraitDraft>(DEFAULT_TRAIT_DRAFT);

  const allPacks = useHomebrewStore((s) => s.packs);
  const savedTraits = useMemo(
    () => collectSavedTraits(activePack, allPacks),
    [activePack, allPacks],
  );

  useEffect(() => {
    if (!entryToEdit) return;
    const { entry } = entryToEdit;
    const loaded = extractEntryFormState(entry);
    setEditingEntryId(entry.id);
    setEditingEntryName(entry.name);
    setKind(entry.kind);
    setName(loaded.name);
    setDescription(loaded.description);
    if (loaded.spellDraft) setSpellDraft(loaded.spellDraft);
    if (loaded.itemDraft) setItemDraft(loaded.itemDraft);
    if (loaded.featCategory) setFeatCategory(loaded.featCategory);
    if (loaded.featGrants) setFeatGrants(loaded.featGrants);
    if (loaded.speciesDraft) setSpeciesDraft(loaded.speciesDraft);
    if (loaded.traitDraft) setTraitDraft(loaded.traitDraft);
    if (loaded.backgroundDraft) setBackgroundDraft(loaded.backgroundDraft);
    if (loaded.classDraft) setClassDraft(loaded.classDraft);
    if (loaded.parentClassId) setParentClassId(loaded.parentClassId);
    if (loaded.subclassFeatures) setSubclassFeatures(loaded.subclassFeatures);
    const entryMods = extractEntryModifiers(entry);
    setLiveModifiers(entryMods);
    setModifierShorthand(modifiersToShorthand(entryMods));
    setStatusMsg(`Editing "${entry.name}" (${entry.kind}).`);
  }, [entryToEdit]);

  const supportsModifiers = kind !== 'spell' && kind !== 'class';

  const handleImportMarkdown = (parsed: ParsedHomebrewMarkdown, rawMarkdown: string) => {
    setStatusMsg(null);

    if (kind === 'trait') {
      const traitBlock = parseSingleTraitMarkdown(
        rawMarkdown,
        parsed.name || 'Untitled Trait',
      );
      setName(traitBlock.name);
      setDescription(traitBlock.description);
      setTraitDraft(toTraitDraft(traitBlock));
      if (traitBlock.suggestedShorthand.length > 0) {
        setModifierShorthand(traitBlock.suggestedShorthand.join('\n'));
      }
      setStatusMsg(`Imported trait "${traitBlock.name}" into Trait editor.`);
      return;
    }

    const isAppendingTraitToSpecies =
      kind === 'species' &&
      name.trim().length > 0 &&
      parsed.detectedKind === 'feat' &&
      (parsed.traitCategoryLabel?.toLowerCase().includes('trait') ?? false);

    if (isAppendingTraitToSpecies) {
      const traitBlock = parseSingleTraitMarkdown(
        rawMarkdown,
        parsed.name || 'Untitled Trait',
      );
      const incomingTrait = {
        ...toTraitDetail(traitBlock),
        id: `trait-${Date.now().toString(36)}-${speciesDraft.traitDetails.length}`,
      };
      const merged = mergeTraitDetails(speciesDraft.traitDetails, [incomingTrait]);
      setSpeciesDraft({
        ...speciesDraft,
        traitsText: merged.map((t) => t.name).join(', '),
        traitDetails: merged,
      });
      if (traitBlock.suggestedShorthand.length > 0) {
        setModifierShorthand(traitBlock.suggestedShorthand.join('\n'));
      }
      return;
    }

    const isMergingSameSpecies =
      kind === 'species' &&
      parsed.detectedKind === 'species' &&
      name.trim().toLowerCase() === parsed.name.toLowerCase() &&
      speciesDraft.traitDetails.length > 0;

    setKind(parsed.detectedKind);
    setName(parsed.name);
    if (!isMergingSameSpecies) {
      setDescription(parsed.description);
    }

    if (parsed.detectedKind === 'species') {
      setSpeciesDraft(
        buildSpeciesDraftFromMarkdown(parsed, speciesDraft, isMergingSameSpecies, savedTraits),
      );
    } else {
      if (parsed.featCategory) {
        setFeatCategory(parsed.featCategory);
      }
      if (parsed.detectedKind === 'feat') {
        const traitBlock = parseSingleTraitMarkdown(
          rawMarkdown,
          parsed.name || 'Untitled Feat',
        );
        setFeatGrants({
          spellGrants: traitBlock.spellGrants ?? [],
          choices: traitBlock.choices ?? [],
        });
      }
    }

    if (parsed.suggestedShorthand.length > 0) {
      setModifierShorthand(parsed.suggestedShorthand.join('\n'));
    }
  };

  const resetFormFields = () => {
    setEditingEntryId(null);
    setEditingEntryName(null);
    setName('');
    setDescription('');
    setLiveModifiers([]);
    setModifierShorthand('');
    setSpellDraft(DEFAULT_SPELL_DRAFT);
    setItemDraft(DEFAULT_ITEM_DRAFT);
    setFeatCategory('general');
    setFeatGrants({ spellGrants: [], choices: [] });
    setSpeciesDraft(DEFAULT_SPECIES_DRAFT);
    setTraitDraft(DEFAULT_TRAIT_DRAFT);
    setBackgroundDraft(DEFAULT_BACKGROUND_DRAFT);
    setClassDraft(createDefaultClassDraft());
    setParentClassId(SRD_CLASSES[0]?.id ?? 'fighter');
    setSubclassFeatures([]);
    onCancelEdit?.();
  };

  const handleSave = (asNewCopy = false) => {
    if (!activePack) return;
    const existingId = !asNewCopy && editingEntryId ? editingEntryId : undefined;
    const entry = buildHomebrewEntry({
      existingId,
      kind,
      name,
      description,
      liveModifiers,
      spellDraft,
      itemDraft,
      featCategory,
      featGrants,
      speciesDraft,
      traitDraft,
      backgroundDraft,
      classDraft,
      parentClassId,
      subclassFeatures,
    });
    if (!entry) return;
    onSaveEntry(activePack.id, entry);
    setStatusMsg(
      existingId
        ? `Updated "${entry.name}" (${entry.kind}) in ${activePack.name}.`
        : `Saved "${entry.name}" (${entry.kind}) to ${activePack.name}.`,
    );
    resetFormFields();
  };

  const handleCancelEdit = () => {
    resetFormFields();
    setStatusMsg('Cancelled editing.');
  };

  return (
    <Card title="Workshop Category Author">
      <div className="tc-homebrew__stack">
        <div className="tc-homebrew__pills" role="tablist" aria-label="Homebrew entry category">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat.kind}
              size="sm"
              variant={kind === cat.kind ? 'primary' : 'ghost'}
              onClick={() => {
                if (cat.kind !== kind) {
                  resetFormFields();
                  setKind(cat.kind);
                }
                setStatusMsg(null);
              }}
            >
              {cat.label}
            </Button>
          ))}
        </div>

        {!activePack && (
          <div className="tc-homebrew__preview">
            <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
              <span className="tc-homebrew__muted">
                No active pack selected. Create or select a pack to save workshop entries.
              </span>
              {onCreateDefaultPack && (
                <Button size="sm" variant="secondary" onClick={onCreateDefaultPack}>
                  <Plus size={14} aria-hidden="true" />
                  <span>Create Default Pack</span>
                </Button>
              )}
            </div>
          </div>
        )}

        <MarkdownImportPanel activeKind={kind} onImportParsed={handleImportMarkdown} />

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Entry Name</span>
          <input
            aria-label="Workshop entry name"
            placeholder={`Enter ${kind} name...`}
            className="tc-homebrew__input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <WorkshopCategoryFields
          kind={kind}
          spellDraft={spellDraft}
          onSpellChange={setSpellDraft}
          itemDraft={itemDraft}
          onItemChange={setItemDraft}
          featCategory={featCategory}
          featGrants={featGrants}
          onFeatCategoryChange={setFeatCategory}
          onFeatGrantsChange={setFeatGrants}
          speciesDraft={speciesDraft}
          savedTraits={savedTraits}
          onSpeciesChange={setSpeciesDraft}
          traitDraft={traitDraft}
          liveModifiers={liveModifiers}
          onTraitChange={setTraitDraft}
          backgroundDraft={backgroundDraft}
          onBackgroundChange={setBackgroundDraft}
          classDraft={classDraft}
          onClassChange={setClassDraft}
          parentClassId={parentClassId}
          subclassFeatures={subclassFeatures}
          onParentClassChange={setParentClassId}
          onSubclassFeaturesChange={setSubclassFeatures}
        />

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Description / Rules Notes</span>
          <textarea
            aria-label="Workshop entry description"
            placeholder="Describe rules, flavor, or special mechanics..."
            className="tc-homebrew__textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        {supportsModifiers && (
          <DetailsDisclosure
            label="Stat Modifiers & Live Smart Preview"
            summary={
              liveModifiers.length > 0 ? `${liveModifiers.length} modifier(s) attached` : 'Optional'
            }
            defaultOpen={liveModifiers.length > 0}
          >
            <ModifierBuilder
              embedded
              ruleNameOverride={name}
              shorthand={modifierShorthand}
              onShorthandChange={setModifierShorthand}
              onModifiersChange={setLiveModifiers}
            />
          </DetailsDisclosure>
        )}

        <div className="tc-homebrew__actions">
          {editingEntryId ? (
            <>
              <Button size="sm" variant="primary" disabled={!activePack || !name.trim()} onClick={() => handleSave(false)}>
                <Check size={14} aria-hidden="true" />
                <span>Update {editingEntryName || name.trim() || kind}</span>
              </Button>
              <Button size="sm" variant="secondary" disabled={!activePack || !name.trim()} onClick={() => handleSave(true)}>
                <Copy size={14} aria-hidden="true" />
                <span>Save as New Copy</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                <X size={14} aria-hidden="true" />
                <span>Cancel Edit</span>
              </Button>
            </>
          ) : (
            <Button size="sm" variant="primary" disabled={!activePack || !name.trim()} onClick={() => handleSave(false)}>
              <Plus size={14} aria-hidden="true" />
              <span>{activePack ? `Save ${kind} to ${activePack.name}` : 'Select or create a Pack first'}</span>
            </Button>
          )}
          {supportsModifiers && (
            <Badge tone={liveModifiers.length > 0 ? 'success' : 'primary'}>
              <Hammer size={12} aria-hidden="true" />
              <span>{liveModifiers.length} modifier(s) attached</span>
            </Badge>
          )}
        </div>

        {statusMsg && <p className="tc-homebrew__success">{statusMsg}</p>}
      </div>
    </Card>
  );
}
