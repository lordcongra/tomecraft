import { useState } from 'react';
import { Hammer, Plus } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { SRD_CLASSES } from '@/data';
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
import { MarkdownImportPanel } from '@/features/homebrew/forms/MarkdownImportPanel';
import {
  ItemAuthorFields,
  SpellAuthorFields,
  type ItemDraft,
  type SpellDraft,
} from '@/features/homebrew/forms/SpellItemAuthorFields';
import type {
  FeatCategory,
  HomebrewEntry,
  HomebrewEntryKind,
  HomebrewPack,
  Modifier,
  SpeciesTraitDetail,
} from '@/types';
import {
  WORKSHOP_CATEGORIES as CATEGORIES,
  inferCategoryFromLabel,
  mergeTraitDetails,
  toTraitDetail,
} from '@/features/homebrew/workshopImportUtils';
import type { ParsedHomebrewMarkdown } from '@/utils/homebrewMarkdownParser';

export interface WorkshopEntryAuthorProps {
  activePack: HomebrewPack | null;
  liveModifiers: Modifier[];
  onSaveEntry: (packId: string, entry: HomebrewEntry) => void;
  onImportShorthand?: (shorthand: string, ruleName?: string) => void;
}

export function WorkshopEntryAuthor({
  activePack,
  liveModifiers,
  onSaveEntry,
  onImportShorthand,
}: WorkshopEntryAuthorProps) {
  const [kind, setKind] = useState<HomebrewEntryKind>('spell');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [spellDraft, setSpellDraft] = useState<SpellDraft>({
    level: 1,
    school: 'evocation',
    castingTime: 'action',
    range: '60 feet',
    concentration: false,
    ritual: false,
    alwaysPrepared: false,
  });

  const [itemDraft, setItemDraft] = useState<ItemDraft>({
    kind: 'wondrous',
    weightLb: 1,
    armorClassBase: 0,
    damageDice: '',
    weaponMastery: '',
    requiresAttunement: false,
  });

  const [featCategory, setFeatCategory] = useState<FeatCategory>('general');
  const [speciesDraft, setSpeciesDraft] = useState<SpeciesDraft>({
    creatureType: 'Humanoid',
    speed: 30,
    size: 'Medium',
    darkvision: 60,
    traitsText: 'Darkvision, Keen Senses',
    traitDetails: [],
  });
  const [backgroundDraft, setBackgroundDraft] = useState<BackgroundDraft>({
    abilityOptions: ['str', 'con', 'wis'],
    originFeatName: 'Tough',
    skillsText: 'athletics, perception',
    toolProficiency: '',
  });
  const [classDraft, setClassDraft] = useState<ClassDraft>({
    hitDie: 8,
    savePrimary: 'con',
    saveSecondary: 'wis',
    primaryAbility: 'wis',
    spellcastingAbility: '',
    weaponMasteryCount: 0,
  });
  const [parentClassId, setParentClassId] = useState(SRD_CLASSES[0]?.id ?? 'fighter');

  const supportsModifiers = kind !== 'spell' && kind !== 'class';

  const buildEntry = (): HomebrewEntry | null => {
    const trimmedName = name.trim();
    if (!trimmedName) return null;
    const id = `hb-${kind}-${Date.now().toString(36)}`;
    const desc = description.trim();

    switch (kind) {
      case 'spell':
        return {
          id,
          kind: 'spell',
          name: trimmedName,
          spell: {
            id,
            name: trimmedName,
            level: spellDraft.level,
            school: spellDraft.school,
            castingTime: spellDraft.castingTime.trim() || 'action',
            range: spellDraft.range.trim() || '60 feet',
            components: { verbal: true, somatic: true },
            duration: spellDraft.concentration ? 'Concentration, up to 1 minute' : 'Instantaneous',
            concentration: spellDraft.concentration,
            ritual: spellDraft.ritual,
            prepared: true,
            alwaysPrepared: spellDraft.alwaysPrepared || undefined,
            description: desc || 'Custom homebrew spell.',
          },
        };
      case 'item':
        return {
          id,
          kind: 'item',
          name: trimmedName,
          item: {
            id,
            name: trimmedName,
            kind: itemDraft.kind,
            quantity: 1,
            weightLb: Math.max(0, itemDraft.weightLb),
            equipped: false,
            requiresAttunement: itemDraft.requiresAttunement,
            attuned: false,
            weaponMastery:
              itemDraft.kind === 'weapon' && itemDraft.weaponMastery
                ? itemDraft.weaponMastery
                : undefined,
            damageDice:
              itemDraft.kind === 'weapon' && itemDraft.damageDice.trim()
                ? itemDraft.damageDice.trim()
                : undefined,
            armorClassBase:
              (itemDraft.kind === 'armor' || itemDraft.kind === 'shield') &&
              itemDraft.armorClassBase > 0
                ? itemDraft.armorClassBase
                : undefined,
            modifiers: liveModifiers,
            notes: desc || undefined,
          },
        };
      case 'feat':
        return {
          id,
          kind: 'feat',
          name: trimmedName,
          category: featCategory,
          description: desc || 'Custom homebrew feat.',
          modifiers: liveModifiers,
        };
      case 'species': {
        const legacyTraits = speciesDraft.traitsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        const detailNames = speciesDraft.traitDetails.map((t) => t.name.trim()).filter(Boolean);
        const mergedTraits = Array.from(new Set([...legacyTraits, ...detailNames]));
        return {
          id,
          kind: 'species',
          name: trimmedName,
          creatureType: speciesDraft.creatureType.trim() || undefined,
          speed: speciesDraft.speed,
          size: speciesDraft.size,
          darkvision: speciesDraft.darkvision > 0 ? speciesDraft.darkvision : undefined,
          traits: mergedTraits,
          traitDetails: speciesDraft.traitDetails.length > 0 ? speciesDraft.traitDetails : undefined,
          description: desc || undefined,
          modifiers: liveModifiers,
        };
      }
      case 'background':
        return {
          id,
          kind: 'background',
          name: trimmedName,
          abilityOptions:
            backgroundDraft.abilityOptions.length > 0
              ? backgroundDraft.abilityOptions
              : ['str', 'dex', 'con'],
          originFeatName: backgroundDraft.originFeatName.trim() || 'Tough',
          skillProficiencies: backgroundDraft.skillsText
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
          toolProficiency: backgroundDraft.toolProficiency.trim() || undefined,
          description: desc || undefined,
          modifiers: liveModifiers,
        };
      case 'class':
        return {
          id,
          kind: 'class',
          name: trimmedName,
          hitDie: classDraft.hitDie,
          savingThrows: [classDraft.savePrimary, classDraft.saveSecondary],
          primaryAbilities: [classDraft.primaryAbility],
          spellcastingAbility: classDraft.spellcastingAbility || undefined,
          weaponMasteryCount:
            classDraft.weaponMasteryCount > 0 ? classDraft.weaponMasteryCount : undefined,
          resourceTemplates: [],
          description: desc || undefined,
        };
      case 'subclass':
        return {
          id,
          kind: 'subclass',
          name: trimmedName,
          parentClassId,
          description: desc || 'Custom homebrew subclass.',
          modifiers: liveModifiers,
        };
    }
  };

  const handleImportMarkdown = (parsed: ParsedHomebrewMarkdown) => {
    setStatusMsg(null);

    const isAppendingTraitToSpecies =
      kind === 'species' &&
      name.trim().length > 0 &&
      parsed.detectedKind === 'feat' &&
      (parsed.traitCategoryLabel?.toLowerCase().includes('trait') ?? false);

    if (isAppendingTraitToSpecies) {
      const incomingTrait: SpeciesTraitDetail = {
        id: `trait-${Date.now().toString(36)}-${speciesDraft.traitDetails.length}`,
        name: parsed.name,
        category: inferCategoryFromLabel(parsed.traitCategoryLabel),
        description: parsed.description,
        modifiers: parsed.modifiers,
        ...(parsed.traitCategoryLabel ? { traitTypeLabel: parsed.traitCategoryLabel } : {}),
      };
      const merged = mergeTraitDetails(speciesDraft.traitDetails, [incomingTrait]);
      setSpeciesDraft({
        ...speciesDraft,
        traitsText: merged.map((t) => t.name).join(', '),
        traitDetails: merged,
      });
      if (parsed.suggestedShorthand.length > 0) {
        onImportShorthand?.(parsed.suggestedShorthand.join('\n'), parsed.name);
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
      const mapped = parsed.traits.map(toTraitDetail);
      const nextDetails = isMergingSameSpecies
        ? mergeTraitDetails(speciesDraft.traitDetails, mapped)
        : mapped;
      setSpeciesDraft({
        creatureType: parsed.creatureType ?? speciesDraft.creatureType ?? 'Humanoid',
        speed: parsed.speed ?? (isMergingSameSpecies ? speciesDraft.speed : 30),
        size: parsed.size ?? (isMergingSameSpecies ? speciesDraft.size : 'Medium'),
        darkvision: parsed.darkvision ?? (isMergingSameSpecies ? speciesDraft.darkvision : 0),
        traitsText: nextDetails.map((t) => t.name).join(', '),
        traitDetails: nextDetails,
      });
    } else if (parsed.featCategory) {
      setFeatCategory(parsed.featCategory);
    }

    if (parsed.suggestedShorthand.length > 0) {
      onImportShorthand?.(parsed.suggestedShorthand.join('\n'), parsed.name);
    }
  };

  const handleSave = () => {
    if (!activePack) return;
    const entry = buildEntry();
    if (!entry) return;
    onSaveEntry(activePack.id, entry);
    setStatusMsg(`Saved "${entry.name}" (${entry.kind}) to ${activePack.name}.`);
    setName('');
    setDescription('');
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
                setKind(cat.kind);
                setStatusMsg(null);
              }}
            >
              {cat.label}
            </Button>
          ))}
        </div>

        <MarkdownImportPanel onImportParsed={handleImportMarkdown} />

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

        {kind === 'spell' && <SpellAuthorFields draft={spellDraft} onChange={setSpellDraft} />}
        {kind === 'item' && <ItemAuthorFields draft={itemDraft} onChange={setItemDraft} />}
        {kind === 'feat' && <FeatAuthorFields category={featCategory} onChange={setFeatCategory} />}
        {kind === 'species' && (
          <SpeciesAuthorFields
            draft={speciesDraft}
            onChange={setSpeciesDraft}
            onImportShorthand={onImportShorthand}
          />
        )}
        {kind === 'background' && (
          <BackgroundAuthorFields draft={backgroundDraft} onChange={setBackgroundDraft} />
        )}
        {kind === 'class' && <ClassAuthorFields draft={classDraft} onChange={setClassDraft} />}
        {kind === 'subclass' && (
          <SubclassAuthorFields parentClassId={parentClassId} onChange={setParentClassId} />
        )}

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

        <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
          <div className="tc-homebrew__actions">
            <Button
              size="sm"
              variant="primary"
              disabled={!activePack || !name.trim()}
              onClick={handleSave}
            >
              <Plus size={14} aria-hidden="true" />
              <span>
                {activePack ? `Save ${kind} to ${activePack.name}` : 'Select or create a Pack first'}
              </span>
            </Button>
            {supportsModifiers && (
              <Badge tone={liveModifiers.length > 0 ? 'success' : 'primary'}>
                <Hammer size={12} aria-hidden="true" />
                <span>{liveModifiers.length} modifier(s) attached</span>
              </Badge>
            )}
          </div>
        </div>

        {statusMsg && <p className="tc-homebrew__success">{statusMsg}</p>}
      </div>
    </Card>
  );
}
