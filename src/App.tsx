/// <reference types="vite-plugin-pwa/react" />
import { useEffect } from 'react';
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
import type { Character } from '@/types';

const NAV_ITEMS: ReadonlyArray<{ id: AppView; label: string }> = [
  { id: 'play', label: 'Play' },
  { id: 'build', label: 'Builder' },
  { id: 'spells', label: 'Spells' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'homebrew', label: 'Homebrew Workshop' },
];

function createStarterCharacter(): Character {
  const now = new Date().toISOString();
  return {
    id: 'starter-kaelen-vance',
    name: 'Kaelen Vance',
    species: 'Human',
    background: 'Soldier',
    classes: [
      {
        classId: 'fighter',
        className: 'Fighter',
        subclassId: 'champion',
        subclassName: 'Champion',
        level: 5,
        hitDie: 10,
        hitDiceUsed: 0,
      },
    ],
    baseAbilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 10 },
    abilityBonuses: { str: 2, dex: 0, con: 1, int: 0, wis: 0, cha: 0 },
    hp: { current: 44, max: 44, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    heroicInspiration: true,
    exhaustion: 0,
    conditions: [],
    concentratingOn: undefined,
    proficientSkills: ['athletics', 'intimidation', 'perception', 'survival'],
    expertiseSkills: [],
    savingThrowProficiencies: ['str', 'con'],
    weaponMasteries: ['sap', 'cleave', 'vex'],
    feats: [
      {
        id: 'feat-tough',
        name: 'Tough',
        category: 'origin',
        sourceLabel: 'Origin Feat (2024)',
        modifiers: [
          {
            id: 'mod-tough-hp',
            sourceId: 'feat:tough',
            sourceLabel: 'Tough (+2 HP/level)',
            target: 'maxHp',
            value: 10,
            stacking: 'stack',
          },
        ],
      },
      {
        id: 'feat-defense',
        name: 'Defense',
        category: 'fighting-style',
        sourceLabel: 'Fighting Style',
        modifiers: [
          {
            id: 'mod-defense-ac',
            sourceId: 'feat:defense',
            sourceLabel: 'Defense Fighting Style (Armored)',
            target: 'ac',
            value: 1,
            stacking: 'stack',
            condition: { kind: 'armored' },
          },
        ],
      },
    ],
    resources: [
      {
        id: 'res-second-wind',
        name: 'Second Wind',
        current: 3,
        max: 3,
        resetOn: 'short-rest',
        sourceLabel: 'Fighter 2024',
      },
      {
        id: 'res-action-surge',
        name: 'Action Surge',
        current: 1,
        max: 1,
        resetOn: 'short-rest',
        sourceLabel: 'Fighter 2',
      },
    ],
    spellSlots: [],
    spells: [],
    inventory: [
      {
        id: 'item-longsword',
        name: 'Longsword +1',
        kind: 'weapon',
        quantity: 1,
        weightLb: 3,
        equipped: true,
        requiresAttunement: false,
        attuned: false,
        weaponMastery: 'sap',
        damageDice: '1d8',
        damageType: 'slashing',
        modifiers: [
          {
            id: 'mod-longsword-hit',
            sourceId: 'item:longsword-1',
            sourceLabel: 'Longsword +1',
            target: 'attackBonus',
            value: 1,
            stacking: 'stack',
          },
          {
            id: 'mod-longsword-dmg',
            sourceId: 'item:longsword-1',
            sourceLabel: 'Longsword +1',
            target: 'damageBonus',
            value: 1,
            stacking: 'stack',
          },
        ],
      },
      {
        id: 'item-greataxe',
        name: 'Greataxe',
        kind: 'weapon',
        quantity: 1,
        weightLb: 7,
        equipped: true,
        requiresAttunement: false,
        attuned: false,
        weaponMastery: 'cleave',
        damageDice: '1d12',
        damageType: 'slashing',
        modifiers: [],
      },
      {
        id: 'item-chain-mail',
        name: 'Chain Mail',
        kind: 'armor',
        quantity: 1,
        weightLb: 55,
        equipped: true,
        requiresAttunement: false,
        attuned: false,
        armorClassBase: 16,
        modifiers: [],
      },
      {
        id: 'item-shield',
        name: 'Shield',
        kind: 'shield',
        quantity: 1,
        weightLb: 6,
        equipped: true,
        requiresAttunement: false,
        attuned: false,
        armorClassBase: 2,
        modifiers: [],
      },
    ],
    currency: { cp: 0, sp: 15, ep: 0, gp: 85, pp: 0 },
    customModifiers: [
      {
        id: 'mod-rage-dmg',
        sourceId: 'cond:raging',
        sourceLabel: 'Rage Damage Bonus',
        target: 'damageBonus',
        value: 2,
        stacking: 'stack',
        condition: { kind: 'condition-active', value: 'raging' },
      },
    ],
    notes: 'Starter 2024 Fighter character.',
    updatedAt: now,
  };
}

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

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (charactersCount === 0) {
      upsertCharacter(createStarterCharacter());
    }
  }, [charactersCount, upsertCharacter]);

  return (
    <div className="app-shell">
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
