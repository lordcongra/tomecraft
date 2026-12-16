import { useMemo, useState } from 'react';
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Badge, Button, Card, DetailsDisclosure } from '@/components/ui';
import {
  CUSTOM_OPTION_VALUE,
  FEAT_CATEGORIES,
  createFeatEntry,
  formatCatalogSourceLabel,
  splitCatalogBySource,
} from '@/features/build/buildUtils';
import type { Character, FeatCategory } from '@/types';
import type { CatalogFeat } from '@/utils/catalogResolver';

export interface FeatPickerSectionProps {
  character: Character;
  featCatalog: readonly CatalogFeat[];
  onUpdateCharacter: (next: Character) => void;
  onConfigureGrant?: (sourceKey: string) => void;
}

export function FeatPickerSection({
  character,
  featCatalog,
  onUpdateCharacter,
  onConfigureGrant,
}: FeatPickerSectionProps) {
  const [filterCategory, setFilterCategory] = useState<FeatCategory | 'all'>('all');
  const [selectedFeatId, setSelectedFeatId] = useState<string>(featCatalog[0]?.id ?? CUSTOM_OPTION_VALUE);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<FeatCategory>('origin');
  const [sourceLabel, setSourceLabel] = useState('PHB 2024');
  const [shorthand, setShorthand] = useState('');

  const filteredFeats = useMemo(() => {
    const list =
      filterCategory === 'all'
        ? featCatalog
        : featCatalog.filter((f) => f.category === filterCategory);
    return splitCatalogBySource(list);
  }, [featCatalog, filterCategory]);

  const selectedCatalogFeat = useMemo(
    () => (selectedFeatId === CUSTOM_OPTION_VALUE ? undefined : featCatalog.find((f) => f.id === selectedFeatId)),
    [featCatalog, selectedFeatId],
  );

  const handleCategoryFilterChange = (next: FeatCategory | 'all') => {
    setFilterCategory(next);
    if (next !== 'all') {
      setCustomCategory(next);
    }
    const visible = next === 'all' ? featCatalog : featCatalog.filter((f) => f.category === next);
    if (visible.length > 0 && selectedFeatId !== CUSTOM_OPTION_VALUE) {
      const stillVisible = visible.some((f) => f.id === selectedFeatId);
      if (!stillVisible) {
        const first = visible[0];
        setSelectedFeatId(first.id);
        setSourceLabel(formatCatalogSourceLabel(first));
      }
    }
  };

  const handleSelectFeat = (value: string) => {
    setSelectedFeatId(value);
    if (value === CUSTOM_OPTION_VALUE) {
      setSourceLabel('2024 Ruleset');
      return;
    }
    const found = featCatalog.find((f) => f.id === value);
    if (found) {
      setCustomCategory(found.category);
      setSourceLabel(formatCatalogSourceLabel(found));
    }
  };

  const handleAddFeat = () => {
    const entry = createFeatEntry({
      catalogFeat: selectedCatalogFeat,
      customName,
      category: customCategory,
      sourceLabel,
      shorthand,
    });
    if (!entry) return;
    onUpdateCharacter({
      ...character,
      feats: [...character.feats, entry],
    });
    setCustomName('');
    setShorthand('');
  };

  return (
    <Card title="2024 Feats (Origin / General / Fighting Style / Epic Boon)">
      <div className="tc-build__list">
        {character.feats.map((feat) => {
          const catalogMatch = featCatalog.find(
            (f) => f.name.toLowerCase() === feat.name.toLowerCase(),
          );
          const hasGrants = Boolean(
            catalogMatch &&
              ((catalogMatch.spellGrants?.length ?? 0) > 0 || (catalogMatch.choices?.length ?? 0) > 0),
          );
          const sourceKey = `feat:${feat.id}`;
          const isConfigured = (character.resolvedChoices?.[sourceKey]?.length ?? 0) > 0;
          return (
            <div key={feat.id} className="tc-build__row-stack">
              <div className="tc-build__row-top">
                <div className="tc-build__row-info">
                  <strong>{feat.name}</strong>
                  <Badge tone="primary">{feat.category}</Badge>
                  <span className="tc-build__muted">{feat.sourceLabel}</span>
                  {feat.modifiers.length > 0 && (
                    <Badge tone="success">{feat.modifiers.length} mod</Badge>
                  )}
                  {hasGrants && (
                    <Badge tone={isConfigured ? 'success' : 'warning'}>
                      {isConfigured ? 'Configured' : 'Pending'}
                    </Badge>
                  )}
                </div>
                <div className="tc-build__actions">
                  {hasGrants && onConfigureGrant && (
                    <Button
                      size="sm"
                      variant={isConfigured ? 'ghost' : 'secondary'}
                      onClick={() => onConfigureGrant(sourceKey)}
                    >
                      <SlidersHorizontal size={14} aria-hidden="true" />
                      <span>Configure Choices</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onUpdateCharacter({
                        ...character,
                        feats: character.feats.filter((f) => f.id !== feat.id),
                      })
                    }
                    aria-label={`Remove feat ${feat.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {(catalogMatch?.description || feat.modifiers.length > 0) && (
                <DetailsDisclosure label="Details" summary={feat.name}>
                  {catalogMatch?.description && (
                    <p className="tc-build__detail-text">{catalogMatch.description}</p>
                  )}
                  {feat.modifiers.length > 0 && (
                    <ul className="tc-build__detail-list">
                      {feat.modifiers.map((mod) => (
                        <li key={mod.id}>
                          <code>{mod.target}</code>: {mod.value >= 0 ? `+${mod.value}` : mod.value} ({mod.stacking}
                          {mod.condition && mod.condition.kind !== 'always' ? `, when ${mod.condition.kind}` : ''})
                        </li>
                      ))}
                    </ul>
                  )}
                </DetailsDisclosure>
              )}
            </div>
          );
        })}

        <div className="tc-build__field-grid">
          <label className="tc-build__field">
            <span className="tc-build__label">Category Filter</span>
            <select
              aria-label="Filter feats by category"
              className="tc-build__select"
              value={filterCategory}
              onChange={(e) => handleCategoryFilterChange(e.target.value as FeatCategory | 'all')}
            >
              <option value="all">All Categories</option>
              {FEAT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </label>

          <label className="tc-build__field">
            <span className="tc-build__label">Select Feat</span>
            <select
              aria-label="Select feat"
              className="tc-build__select"
              value={selectedFeatId}
              onChange={(e) => handleSelectFeat(e.target.value)}
            >
              {filteredFeats.srd.length > 0 && (
                <optgroup label="PHB 2024">
                  {filteredFeats.srd.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.category})
                    </option>
                  ))}
                </optgroup>
              )}
              {filteredFeats.homebrew.length > 0 && (
                <optgroup label="Homebrew">
                  {filteredFeats.homebrew.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.category})
                    </option>
                  ))}
                </optgroup>
              )}
              <option value={CUSTOM_OPTION_VALUE}>Custom Feat...</option>
            </select>
          </label>
        </div>

        {selectedCatalogFeat && (
          <DetailsDisclosure
            label="Details"
            summary={selectedCatalogFeat.name}
            badge={<Badge tone="primary">{selectedCatalogFeat.category}</Badge>}
          >
            <p className="tc-build__detail-text">{selectedCatalogFeat.description}</p>
            {selectedCatalogFeat.modifiers.length > 0 && (
              <ul className="tc-build__detail-list">
                {selectedCatalogFeat.modifiers.map((mod) => (
                  <li key={mod.id}>
                    <code>{mod.target}</code>: {mod.value >= 0 ? `+${mod.value}` : mod.value} ({mod.stacking}
                    {mod.condition && mod.condition.kind !== 'always' ? `, when ${mod.condition.kind}` : ''})
                  </li>
                ))}
              </ul>
            )}
          </DetailsDisclosure>
        )}

        <div className="tc-build__field-grid">
          {selectedFeatId === CUSTOM_OPTION_VALUE && (
            <>
              <input
                aria-label="Feat name"
                placeholder="Feat name (e.g. Alert)"
                className="tc-build__input"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
              <select
                aria-label="Feat category"
                className="tc-build__select"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as FeatCategory)}
              >
                {FEAT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </>
          )}
          <input
            aria-label="Feat source"
            placeholder="Source label"
            className="tc-build__input"
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
          />
          <input
            aria-label="Feat modifiers shorthand"
            placeholder="Optional extra: +3 initiative"
            className="tc-build__input"
            value={shorthand}
            onChange={(e) => setShorthand(e.target.value)}
          />
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={handleAddFeat}
          style={{ alignSelf: 'flex-start' }}
        >
          <Plus size={14} aria-hidden="true" />
          <span>Add Feat</span>
        </Button>
      </div>
    </Card>
  );
}
