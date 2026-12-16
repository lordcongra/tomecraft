import type { ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import type { ActionEconomy, SpeciesSubTrait } from '@/types';

const ACTION_ECONOMY_OPTIONS: ReadonlyArray<{ value: ActionEconomy | ''; label: string }> = [
  { value: '', label: 'Passive / None' },
  { value: 'action', label: 'Action' },
  { value: 'bonus-action', label: 'Bonus Action' },
  { value: 'reaction', label: 'Reaction' },
  { value: 'free', label: 'Free' },
];

export interface SubTraitListEditorProps {
  parentId: string;
  subTraits: SpeciesSubTrait[];
  onChange: (next: SpeciesSubTrait[]) => void;
  extraActions?: ReactNode;
}

export function SubTraitListEditor({
  parentId,
  subTraits,
  onChange,
  extraActions,
}: SubTraitListEditorProps) {
  const handleAdd = () => {
    const nextSub: SpeciesSubTrait = {
      id: `${parentId}-sub-${subTraits.length}-${Date.now().toString(36)}`,
      name: 'New Sub-Trait',
      description: '',
      modifiers: [],
    };
    onChange([...subTraits, nextSub]);
  };

  const handleUpdate = (subId: string, patch: Partial<SpeciesSubTrait>) => {
    onChange(subTraits.map((s) => (s.id === subId ? { ...s, ...patch } : s)));
  };

  const handleRemove = (subId: string) => {
    onChange(subTraits.filter((s) => s.id !== subId));
  };

  return (
    <div className="tc-homebrew__stack" style={{ gap: 6 }}>
      {subTraits.length > 0 && (
        <div
          className="tc-homebrew__stack"
          style={{ gap: 6, paddingLeft: 12, borderLeft: '2px solid var(--primary)' }}
        >
          {subTraits.map((sub) => (
            <div key={sub.id} className="tc-homebrew__stack" style={{ gap: 4 }}>
              <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
                <input
                  aria-label={`Edit sub-trait name ${sub.name}`}
                  className="tc-homebrew__input"
                  style={{ flex: 1 }}
                  value={sub.name}
                  onChange={(e) => handleUpdate(sub.id, { name: e.target.value })}
                />
                <select
                  aria-label={`Edit sub-trait action economy ${sub.name}`}
                  className="tc-homebrew__select"
                  style={{ width: 120 }}
                  value={sub.actionEconomy ?? ''}
                  onChange={(e) =>
                    handleUpdate(sub.id, {
                      actionEconomy: (e.target.value || undefined) as ActionEconomy | undefined,
                    })
                  }
                >
                  {ACTION_ECONOMY_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove sub-trait ${sub.name}`}
                  onClick={() => handleRemove(sub.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </Button>
              </div>
              <input
                aria-label={`Edit sub-trait description ${sub.name}`}
                className="tc-homebrew__input"
                value={sub.description}
                placeholder="Sub-trait description..."
                onChange={(e) => handleUpdate(sub.id, { description: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}
      <div className="tc-homebrew__actions">
        <Button size="sm" variant="ghost" onClick={handleAdd}>
          <Plus size={14} aria-hidden="true" />
          <span>Add Sub-Trait</span>
        </Button>
        {extraActions}
      </div>
    </div>
  );
}
