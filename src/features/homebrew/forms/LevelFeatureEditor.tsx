import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, NumberSpinner } from '@/components/ui';
import { GrantChoiceEditor } from '@/features/homebrew/forms/GrantChoiceEditor';
import type { LevelFeature } from '@/types';

export interface LevelFeatureEditorProps {
  features: LevelFeature[];
  onChange: (next: LevelFeature[]) => void;
  label?: string;
}

export function LevelFeatureEditor({
  features,
  onChange,
  label = 'Level Features & Grants',
}: LevelFeatureEditorProps) {
  const [newLevel, setNewLevel] = useState(1);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const handleAddFeature = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const next: LevelFeature = {
      level: newLevel,
      name: trimmed,
      description: newDescription.trim(),
    };
    const updated = [...features, next].sort((a, b) => a.level - b.level);
    onChange(updated);
    setNewName('');
    setNewDescription('');
  };

  const updateFeature = (idx: number, patch: Partial<LevelFeature>) => {
    onChange(features.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const removeFeature = (idx: number) => {
    onChange(features.filter((_, i) => i !== idx));
  };

  return (
    <div className="tc-homebrew__stack">
      <span className="tc-homebrew__label">
        {label} ({features.length})
      </span>
      <div className="tc-homebrew__preview">
        <div className="tc-homebrew__field-grid">
          <label className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Unlock Level</span>
            <NumberSpinner
              ariaLabel="New feature unlock level"
              min={1}
              max={20}
              value={newLevel}
              onChange={setNewLevel}
            />
          </label>
          <label className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Feature Name</span>
            <input
              aria-label="New feature name"
              placeholder="e.g. Arcane Initiation"
              className="tc-homebrew__input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </label>
        </div>
        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Feature Description</span>
          <input
            aria-label="New feature description"
            placeholder="Describe what this feature grants..."
            className="tc-homebrew__input"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />
        </label>
        <div className="tc-homebrew__actions">
          <Button
            size="sm"
            variant="secondary"
            disabled={!newName.trim()}
            onClick={handleAddFeature}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Level Feature</span>
          </Button>
        </div>
      </div>

      {features.map((feat, idx) => (
        <div
          key={`${feat.level}-${feat.name}-${idx}`}
          className="tc-homebrew__row"
          style={{ flexDirection: 'column', alignItems: 'stretch' }}
        >
          <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
            <div className="tc-homebrew__actions">
              <Badge tone="primary">Lvl {feat.level}</Badge>
              <strong>{feat.name}</strong>
            </div>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Remove feature ${feat.name}`}
              onClick={() => removeFeature(idx)}
            >
              <Trash2 size={14} aria-hidden="true" />
            </Button>
          </div>
          {feat.description && <span className="tc-homebrew__muted">{feat.description}</span>}
          <GrantChoiceEditor
            title={`Feature Grants & Choices (${feat.name})`}
            defaultOpen={false}
            spellGrants={feat.spellGrants ?? []}
            choices={feat.choices ?? []}
            onChange={({ spellGrants, choices }) =>
              updateFeature(idx, {
                spellGrants: spellGrants.length > 0 ? spellGrants : undefined,
                choices: choices.length > 0 ? choices : undefined,
              })
            }
          />
        </div>
      ))}
    </div>
  );
}
