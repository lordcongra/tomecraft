import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, DetailsDisclosure, NumberSpinner } from '@/components/ui';
import {
  CUSTOM_OPTION_VALUE,
  addClassToCharacter,
  applySubclassToCharacter,
  removeClassFromCharacter,
  splitCatalogBySource,
} from '@/features/build/buildUtils';
import { LevelUpModal } from '@/features/build/LevelUpModal';
import { syncCharacterSpellSlots } from '@/features/build/levelUpUtils';
import type { Character, ClassLevel } from '@/types';
import type { CatalogClass, CatalogFeat, CatalogSubclass } from '@/utils/catalogResolver';

export interface ClassProgressionSectionProps {
  character: Character;
  classCatalog: readonly CatalogClass[];
  subclassCatalog: readonly CatalogSubclass[];
  featCatalog: readonly CatalogFeat[];
  onUpdateCharacter: (next: Character, pendingGrantKey?: string) => void;
}

export function ClassProgressionSection({
  character,
  classCatalog,
  subclassCatalog,
  featCatalog,
  onUpdateCharacter,
}: ClassProgressionSectionProps) {
  const [selectedClassId, setSelectedClassId] = useState(classCatalog[0]?.id ?? 'fighter');
  const [customSubclassMap, setCustomSubclassMap] = useState<Record<string, boolean>>({});
  const [levelUpPrompt, setLevelUpPrompt] = useState<{ classId: string; newLevel: number } | null>(null);

  const groupedClasses = useMemo(() => splitCatalogBySource(classCatalog), [classCatalog]);

  const handleAddClass = () => {
    const cls = classCatalog.find((c) => c.id === selectedClassId);
    if (!cls) return;
    onUpdateCharacter(syncCharacterSpellSlots(addClassToCharacter(character, cls)));
  };

  const handleUpdateClass = (classId: string, patch: Partial<ClassLevel>) => {
    const next = {
      ...character,
      classes: character.classes.map((cls) => (cls.classId === classId ? { ...cls, ...patch } : cls)),
    };
    onUpdateCharacter(syncCharacterSpellSlots(next));
  };

  const handleLevelChange = (cls: ClassLevel, nextLevel: number) => {
    if (nextLevel > cls.level) {
      setLevelUpPrompt({ classId: cls.classId, newLevel: nextLevel });
      return;
    }
    if (nextLevel < cls.level) {
      handleUpdateClass(cls.classId, { level: nextLevel });
    }
  };

  const handleSubclassChange = (classId: string, value: string, matchingSubclasses: readonly CatalogSubclass[]) => {
    if (value === '') {
      setCustomSubclassMap((prev) => ({ ...prev, [classId]: false }));
      onUpdateCharacter(syncCharacterSpellSlots(applySubclassToCharacter(character, classId, null)));
      return;
    }
    if (value === CUSTOM_OPTION_VALUE) {
      setCustomSubclassMap((prev) => ({ ...prev, [classId]: true }));
      return;
    }
    const found = matchingSubclasses.find((s) => s.id === value) ?? null;
    setCustomSubclassMap((prev) => ({ ...prev, [classId]: false }));
    onUpdateCharacter(syncCharacterSpellSlots(applySubclassToCharacter(character, classId, found)));
  };

  return (
    <Card title="2024 Classes & Levels">
      <div className="tc-build__list">
        {character.classes.length === 0 && (
          <p className="tc-build__hint">
            No classes added yet. Select a class below and click Add Class to set your level, hit die, and saving throws.
          </p>
        )}
        {character.classes.map((cls) => {
          const matchingSubclasses = subclassCatalog.filter((s) => s.parentClassId === cls.classId);
          const groupedSubs = splitCatalogBySource(matchingSubclasses);
          const matchedSub =
            matchingSubclasses.find((s) => s.id === cls.subclassId) ??
            matchingSubclasses.find(
              (s) => cls.subclassName && s.name.toLowerCase() === cls.subclassName.toLowerCase(),
            ) ??
            null;
          const isCustomSub =
            Boolean(customSubclassMap[cls.classId]) ||
            (Boolean(cls.subclassName) && !matchedSub);

          const matchedClass = classCatalog.find((c) => c.id === cls.classId) ?? null;
          const unlockedFeatures =
            matchedClass?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? [];
          const unlockedSubFeatures =
            matchedSub?.featuresByLevel?.filter((f) => f.level <= cls.level) ?? [];

          return (
            <div key={cls.classId} className="tc-build__row-stack">
              <div className="tc-build__row-top">
                <div className="tc-build__row-info">
                  <strong>{cls.className}</strong>
                  <Badge tone="primary">d{cls.hitDie}</Badge>
                  {cls.level < 3 && (
                    <span className="tc-build__hint">Subclass unlocks at Lv 3</span>
                  )}
                </div>

                <div className="tc-build__actions">
                  <select
                    aria-label={`${cls.className} subclass`}
                    className="tc-build__select tc-build__select--compact"
                    value={isCustomSub ? CUSTOM_OPTION_VALUE : (matchedSub?.id ?? '')}
                    onChange={(e) => handleSubclassChange(cls.classId, e.target.value, matchingSubclasses)}
                  >
                    <option value="">{cls.level < 3 ? 'Subclass (Lv 3)' : 'Select Subclass...'}</option>
                    {groupedSubs.srd.length > 0 && (
                      <optgroup label="PHB 2024">
                        {groupedSubs.srd.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {groupedSubs.homebrew.length > 0 && (
                      <optgroup label="Homebrew">
                        {groupedSubs.homebrew.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value={CUSTOM_OPTION_VALUE}>Custom Subclass...</option>
                  </select>

                  {isCustomSub && (
                    <input
                      aria-label={`${cls.className} custom subclass`}
                      placeholder="Custom subclass"
                      className="tc-build__input tc-build__input--compact"
                      style={{ width: 140 }}
                      value={cls.subclassName ?? ''}
                      onChange={(e) =>
                        onUpdateCharacter(
                          syncCharacterSpellSlots(
                            applySubclassToCharacter(character, cls.classId, null, e.target.value),
                          ),
                        )
                      }
                    />
                  )}

                  <NumberSpinner
                    ariaLabel={`${cls.className} level`}
                    min={1}
                    max={20}
                    compact
                    value={cls.level}
                    onChange={(level) => handleLevelChange(cls, level)}
                  />

                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      onUpdateCharacter(
                        syncCharacterSpellSlots(
                          removeClassFromCharacter(character, cls.classId, classCatalog, subclassCatalog),
                        ),
                      )
                    }
                    aria-label={`Remove ${cls.className}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <DetailsDisclosure label="Details" summary={`${cls.className} Lv ${cls.level}`}>
                {matchedClass?.description && (
                  <p className="tc-build__detail-text">{matchedClass.description}</p>
                )}
                <div className="tc-build__detail-meta">
                  <Badge tone="primary">Hit Die: d{cls.hitDie}</Badge>
                  {matchedClass && (
                    <>
                      <Badge>
                        Saves: {matchedClass.savingThrowProficiencies.map((s) => s.toUpperCase()).join(', ')}
                      </Badge>
                      <Badge>
                        Primary: {matchedClass.primaryAbilities.map((a) => a.toUpperCase()).join(', ')}
                      </Badge>
                    </>
                  )}
                </div>
                {unlockedFeatures.length > 0 && (
                  <ul className="tc-build__detail-list">
                    {unlockedFeatures.map((feat) => (
                      <li key={`${feat.level}-${feat.name}`}>
                        <strong>Lv {feat.level} — {feat.name}:</strong> {feat.description}
                      </li>
                    ))}
                  </ul>
                )}
                {matchedSub && (
                  <DetailsDisclosure
                    label={matchedSub.name}
                    badge={<Badge tone="primary">Subclass</Badge>}
                  >
                    <p className="tc-build__detail-text">{matchedSub.description}</p>
                    {unlockedSubFeatures.length > 0 && (
                      <ul className="tc-build__detail-list">
                        {unlockedSubFeatures.map((feat) => (
                          <li key={`${feat.level}-${feat.name}`}>
                            <strong>Lv {feat.level} — {feat.name}:</strong> {feat.description}
                          </li>
                        ))}
                      </ul>
                    )}
                  </DetailsDisclosure>
                )}
              </DetailsDisclosure>
            </div>
          );
        })}

        <div className="tc-build__actions">
          <select
            aria-label="Add class"
            className="tc-build__select"
            style={{ width: 'auto', flex: 1 }}
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            <optgroup label="PHB 2024">
              {groupedClasses.srd.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (d{c.hitDie})
                </option>
              ))}
            </optgroup>
            {groupedClasses.homebrew.length > 0 && (
              <optgroup label="Homebrew">
                {groupedClasses.homebrew.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (d{c.hitDie})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <Button size="sm" variant="primary" onClick={handleAddClass}>
            <Plus size={14} aria-hidden="true" />
            <span>Add Class</span>
          </Button>
        </div>
      </div>

      <LevelUpModal
        open={levelUpPrompt !== null}
        character={character}
        targetClass={
          levelUpPrompt
            ? character.classes.find((c) => c.classId === levelUpPrompt.classId) ?? null
            : null
        }
        newLevel={levelUpPrompt?.newLevel ?? 1}
        classCatalog={classCatalog}
        subclassCatalog={subclassCatalog}
        featCatalog={featCatalog}
        onClose={() => setLevelUpPrompt(null)}
        onConfirm={(next, pendingGrantKey) => {
          setLevelUpPrompt(null);
          onUpdateCharacter(next, pendingGrantKey);
        }}
      />
    </Card>
  );
}
