/// <reference types="vite-plugin-pwa/react" />
import { useEffect, type CSSProperties } from 'react';
import { Backpack, BookOpen, Hammer, RefreshCw, Sparkles, Swords, Wand2 } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Badge, Button } from '@/components/ui';
import { BuildView } from '@/features/build/BuildView';
import { DiceTray } from '@/features/dice/DiceTray';
import { HomebrewView } from '@/features/homebrew/HomebrewView';
import { InventoryView } from '@/features/inventory/InventoryView';
import { PlayView } from '@/features/play/PlayView';
import { CharacterSidebar } from '@/features/sidebar/CharacterSidebar';
import { SpellsView } from '@/features/spells/SpellsView';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useUiStore, type AppView } from '@/store/useUiStore';
import { createBlankCharacter } from '@/utils/characterFactory';

const NAV_ITEMS: ReadonlyArray<{ id: AppView; label: string }> = [
  { id: 'play', label: 'Play' },
  { id: 'build', label: 'Builder' },
  { id: 'spells', label: 'Spells' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'homebrew', label: 'Homebrew Workshop' },
];

function renderNavIcon(view: AppView) {
  switch (view) {
    case 'play':
      return <Swords size={15} aria-hidden="true" />;
    case 'build':
      return <Hammer size={15} aria-hidden="true" />;
    case 'spells':
      return <Wand2 size={15} aria-hidden="true" />;
    case 'inventory':
      return <Backpack size={15} aria-hidden="true" />;
    case 'homebrew':
      return <Sparkles size={15} aria-hidden="true" />;
  }
}

export default function App() {
  const activeView = useUiStore((s) => s.activeView);
  const setActiveView = useUiStore((s) => s.setActiveView);
  const charactersCount = useCharacterStore((s) => s.characters.length);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);
  const activePrimary = useCharacterStore(
    (s) => s.characters.find((c) => c.id === s.activeCharacterId)?.theme?.primary,
  );
  const activeSecondary = useCharacterStore(
    (s) => s.characters.find((c) => c.id === s.activeCharacterId)?.theme?.secondary,
  );

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (charactersCount === 0) {
      upsertCharacter(createBlankCharacter());
    }
  }, [charactersCount, upsertCharacter]);

  const themeVars: Record<string, string> = {};
  if (activePrimary) themeVars['--primary'] = activePrimary;
  if (activeSecondary) themeVars['--secondary'] = activeSecondary;

  return (
    <div className="app-shell" style={themeVars as CSSProperties}>
      {needRefresh && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: '8px 16px',
            backgroundColor: 'var(--row-odd)',
            borderBottom: '1px solid var(--border-strong)',
          }}
        >
          <Badge tone="primary">Update available</Badge>
          <Button size="sm" variant="primary" onClick={() => updateServiceWorker(true)}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>Update available — Reload</span>
          </Button>
        </div>
      )}

      <header className="app-header">
        <div className="app-brand">
          <BookOpen className="app-brand-icon" size={24} aria-hidden="true" />
          <h1 className="app-brand-title">Tomecraft</h1>
          <span className="app-brand-subtitle">2024 D&amp;D 5e</span>
        </div>

        <nav aria-label="Primary navigation" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {NAV_ITEMS.map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={activeView === item.id ? 'primary' : 'ghost'}
              onClick={() => setActiveView(item.id)}
              aria-current={activeView === item.id ? 'page' : undefined}
            >
              {renderNavIcon(item.id)}
              <span>{item.label}</span>
            </Button>
          ))}
        </nav>
      </header>

      <div className="app-body">
        <CharacterSidebar />
        <main className="app-main">
          {activeView === 'play' && <PlayView />}
          {activeView === 'build' && <BuildView />}
          {activeView === 'spells' && <SpellsView />}
          {activeView === 'inventory' && <InventoryView />}
          {activeView === 'homebrew' && <HomebrewView />}
        </main>
      </div>

      <DiceTray />
    </div>
  );
}
