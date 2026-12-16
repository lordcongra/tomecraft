import { useEffect, useMemo, useState } from 'react';
import { ArrowUpCircle, Sparkles } from 'lucide-react';
import { Badge, Button, DetailsDisclosure, Modal, NumberSpinner } from '@/components/ui';
import {
  applySubclassToCharacter,
  createFeatEntry,
  splitCatalogBySource,
} from '@/features/build/buildUtils';
import {
  characterHasToughFeat,
  computeLevelUpHpGain,
  computeSpellSlotPools,
  getAsiLevelsUnlocked,
  shouldPromptSubclass,
  syncCharacterSpellSlots,
} from '@/features/build/levelUpUtils';
import type { Character, ClassLevel } from '@/types';
import type { CatalogClass, CatalogFeat, CatalogSubclass } from '@/utils/catalogResolver';
import { abilityScoreToModifier } from '@/utils/statResolver';

export interface LevelUpModalProps {
  open: boolean;
  character: Character;
  targetClass: ClassLevel | null;
  newLevel: number;
  classCatalog: readonly CatalogClass[];
  subclassCatalog: readonly CatalogSubclass[];
  featCatalog: readonly CatalogFeat[];
  onClose: () => void;
  onConfirm: (nextCharacter: Character, pendingFeatSourceKey?: string) => void;
}

export function LevelUpModal({
  open,
  character,
  targetClass,
  newLevel,
  classCatalog,
  subclassCatalog,
  featCatalog,
  onClose,
  onConfirm,
}: LevelUpModalProps) {
  const [hpMode, setHpMode] = useState<'average' | 'roll'>('average');
  const [rollValue, setRollValue] = useState<number>(5);
  const [selectedSubclassId, setSelectedSubclassId] = useState<string>('');
  const [selectedAsiFeatId, setSelectedAsiFeatId] = useState<string>('ability-score-improvement');

  useEffect(() => {
    if (!open || !targetClass) return;
    const avg = Math.floor(targetClass.hitDie / 2) + 1;
    setHpMode('average');
    setRollValue(avg);
    setSelectedSubclassId('');
    const hasAsiFeat = featCatalog.some((f) => f.id === 'ability-score-improvement');
    setSelectedAsiFeatId(hasAsiFeat ? 'ability-score-improvement' : '');
  }, [open, targetClass, featCatalog]);

  const matchedClass = useMemo(
    () => (targetClass ? classCatalog.find((c) => c.id === targetClass.classId) ?? null : null),
    [classCatalog, targetClass],
  );

  const matchingSubclasses = useMemo(
    () => (targetClass ? subclassCatalog.filter((s) => s.parentClassId === targetClass.classId) : []),
    [subclassCatalog, targetClass],
  );

  const groupedSubclasses = useMemo(
    () => splitCatalogBySource(matchingSubclasses),
    [matchingSubclasses],
  );

  const eligibleFeats = useMemo(
    () =>
      featCatalog.filter(
        (f) => f.category === 'general' || f.category === 'fighting-style' || f.category === 'origin',
      ),
    [featCatalog],
  );

  const groupedFeats = useMemo(() => splitCatalogBySource(eligibleFeats), [eligibleFeats]);

  if (!targetClass) return null;

  const prevLevel = targetClass.level;
  const levelsGained = Math.max(1, newLevel - prevLevel);
  const conScore = (character.baseAbilities.con ?? 10) + (character.abilityBonuses.con ?? 0);
  const conMod = abilityScoreToModifier(conScore);
  const hasTough = characterHasToughFeat(character);

  const hpBreakdown = computeLevelUpHpGain({
    hitDie: targetClass.hitDie,
    conMod,
    mode: hpMode,
    rollValue,
    hasTough,
    levelsGained,
  });

  const needsSubclass = shouldPromptSubclass(targetClass, newLevel);
  const asiLevels = getAsiLevelsUnlocked(prevLevel, newLevel, targetClass.classId);

  const activeSubclassId = selectedSubclassId || targetClass.subclassId;
  const matchedSub =
    matchingSubclasses.find((s) => s.id === activeSubclassId) ??
    matchingSubclasses.find(
      (s) =>
        targetClass.subclassName &&
        s.name.toLowerCase() === targetClass.subclassName.toLowerCase(),
    ) ??
    null;

  const unlockedClassFeatures =
    matchedClass?.featuresByLevel?.filter((f) => f.level > prevLevel && f.level <= newLevel) ?? [];
  const unlockedSubFeatures =
    matchedSub?.featuresByLevel?.filter((f) => f.level > prevLevel && f.level <= newLevel) ?? [];

  const previewClasses = character.classes.map((cls) =>
    cls.classId === targetClass.classId
      ? {
          ...cls,
          level: newLevel,
          subclassId: matchedSub?.id ?? cls.subclassId,
          subclassName: matchedSub?.name ?? cls.subclassName,
        }
      : cls,
  );
  const previewSlots = character.spellSlotsManualOverride
    ? character.spellSlots
    : computeSpellSlotPools(previewClasses, character.spellSlots);

  const handleConfirm = () => {
    let next: Character = {
      ...character,
      classes: character.classes.map((cls) =>
        cls.classId === targetClass.classId ? { ...cls, level: newLevel } : cls,
      ),
      hp: {
        ...character.hp,
        max: character.hp.max + hpBreakdown.totalGain,
        current: character.hp.current + hpBreakdown.totalGain,
      },
    };

    if (needsSubclass && selectedSubclassId) {
      const sub = matchingSubclasses.find((s) => s.id === selectedSubclassId) ?? null;
      if (sub) {
        next = applySubclassToCharacter(next, targetClass.classId, sub);
      }
    }

    let pendingFeatSourceKey: string | undefined;
    if (asiLevels.length > 0 && selectedAsiFeatId) {
      const catalogFeat = featCatalog.find((f) => f.id === selectedAsiFeatId);
      if (catalogFeat) {
        const entry = createFeatEntry({
          catalogFeat,
          customName: catalogFeat.name,
          category: catalogFeat.category,
          sourceLabel: `${targetClass.className} Lv ${asiLevels[0]}`,
          shorthand: '',
        });
        if (entry) {
          next = { ...next, feats: [...next.feats, entry] };
          if ((catalogFeat.choices?.length ?? 0) > 0 || (catalogFeat.spellGrants?.length ?? 0) > 0) {
            pendingFeatSourceKey = `feat:${entry.id}`;
          }
        }
      }
    }

    next = syncCharacterSpellSlots(next);
    onConfirm(next, pendingFeatSourceKey);
  };

  return (
    <Modal
      open={open}
      title={`Level Up: ${targetClass.className} (Lv ${prevLevel} → Lv ${newLevel})`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleConfirm}>
            <ArrowUpCircle size={15} aria-hidden="true" />
            <span>Confirm Level {newLevel}</span>
          </Button>
        </>
      }
    >
      <div className="tc-build__list">
        <div className="tc-build__row-stack">
          <div className="tc-build__row-top">
            <div className="tc-build__row-info">
              <strong>Hit Points</strong>
              <Badge tone="primary">d{targetClass.hitDie}</Badge>
              <Badge tone="success">+{hpBreakdown.totalGain} Max HP</Badge>
            </div>
            <div className="tc-build__actions">
              <Button
                size="sm"
                variant={hpMode === 'average' ? 'primary' : 'ghost'}
                onClick={() => setHpMode('average')}
              >
                Fixed Average ({Math.floor(targetClass.hitDie / 2) + 1})
              </Button>
              <Button
                size="sm"
                variant={hpMode === 'roll' ? 'primary' : 'ghost'}
                onClick={() => setHpMode('roll')}
              >
                Custom Roll
              </Button>
              {hpMode === 'roll' && (
                <NumberSpinner
                  ariaLabel="Hit die roll"
                  min={1}
                  max={targetClass.hitDie}
                  compact
                  value={rollValue}
                  onChange={setRollValue}
                />
              )}
            </div>
          </div>
          <p className="tc-build__hint">
            Base {hpBreakdown.basePerLevel} {conMod >= 0 ? `+ ${conMod}` : `- ${Math.abs(conMod)}`} CON
            {hasTough ? ' + 2 Tough' : ''}
            {levelsGained > 1 ? ` × ${levelsGained} levels` : ''} → Max HP {character.hp.max} →{' '}
            {character.hp.max + hpBreakdown.totalGain}
          </p>
        </div>

        {needsSubclass && (
          <div className="tc-build__row-stack">
            <div className="tc-build__row-info">
              <strong>Subclass Unlocked (Lv 3)</strong>
              <Badge tone="warning">Required</Badge>
            </div>
            <select
              aria-label="Choose subclass on level up"
              className="tc-build__select"
              value={selectedSubclassId}
              onChange={(e) => setSelectedSubclassId(e.target.value)}
            >
              <option value="">Choose Subclass Later...</option>
              {groupedSubclasses.srd.length > 0 && (
                <optgroup label="PHB 2024">
                  {groupedSubclasses.srd.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {groupedSubclasses.homebrew.length > 0 && (
                <optgroup label="Homebrew">
                  {groupedSubclasses.homebrew.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        )}

        {asiLevels.length > 0 && (
          <div className="tc-build__row-stack">
            <div className="tc-build__row-info">
              <strong>Ability Score Improvement / Feat (Lv {asiLevels.join(', ')})</strong>
              <Badge tone="primary">Milestone</Badge>
            </div>
            <select
              aria-label="Choose ASI or Feat"
              className="tc-build__select"
              value={selectedAsiFeatId}
              onChange={(e) => setSelectedAsiFeatId(e.target.value)}
            >
              <option value="">Decide Later...</option>
              {groupedFeats.srd.length > 0 && (
                <optgroup label="PHB 2024">
                  {groupedFeats.srd.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.category})
                    </option>
                  ))}
                </optgroup>
              )}
              {groupedFeats.homebrew.length > 0 && (
                <optgroup label="Homebrew">
                  {groupedFeats.homebrew.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.category})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {selectedAsiFeatId === 'ability-score-improvement' && (
              <p className="tc-build__hint">
                <Sparkles size={12} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Confirming will open the choice resolver to pick your +2 / +1+1 ability increases.
              </p>
            )}
          </div>
        )}

        {(unlockedClassFeatures.length > 0 || unlockedSubFeatures.length > 0) && (
          <DetailsDisclosure
            label="Newly Unlocked Features"
            badge={<Badge tone="primary">{unlockedClassFeatures.length + unlockedSubFeatures.length}</Badge>}
            defaultOpen
          >
            <ul className="tc-build__detail-list">
              {unlockedClassFeatures.map((feat) => (
                <li key={`cls-${feat.level}-${feat.name}`}>
                  <strong>Lv {feat.level} — {feat.name}:</strong> {feat.description}
                </li>
              ))}
              {unlockedSubFeatures.map((feat) => (
                <li key={`sub-${feat.level}-${feat.name}`}>
                  <strong>Lv {feat.level} ({matchedSub?.name}) — {feat.name}:</strong> {feat.description}
                </li>
              ))}
            </ul>
          </DetailsDisclosure>
        )}

        {previewSlots.length > 0 && (
          <div className="tc-build__row-stack">
            <div className="tc-build__row-info">
              <strong>2024 Spell Slots</strong>
              <Badge tone={character.spellSlotsManualOverride ? 'warning' : 'success'}>
                {character.spellSlotsManualOverride ? 'Manual Override' : 'Auto-Synced'}
              </Badge>
            </div>
            <div className="tc-build__pills">
              {previewSlots.map((slot) => (
                <Badge key={`${slot.level}-${slot.isPactMagic ? 'pact' : 'std'}`} tone="primary">
                  {slot.isPactMagic ? `Pact Lv ${slot.level}` : `Lv ${slot.level}`}: {slot.max}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
