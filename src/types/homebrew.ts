import type { Item } from '@/types/equipment';
import type { Modifier } from '@/types/modifiers';
import type { Spell } from '@/types/spells';

/**
 * A single authored or imported homebrew entity.
 */
export type HomebrewEntry =
  | {
      id: string;
      kind: 'feat';
      name: string;
      description: string;
      modifiers: Modifier[];
    }
  | {
      id: string;
      kind: 'item';
      name: string;
      item: Item;
    }
  | {
      id: string;
      kind: 'spell';
      name: string;
      spell: Spell;
    };

/**
 * A portable collection of homebrew content with schema versioning.
 */
export interface HomebrewPack {
  id: string;
  name: string;
  version: string;
  author: string;
  ruleset: '2024' | '2014-adapted';
  entries: HomebrewEntry[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Diagnostic report produced when adapting 2014 5e content to 2024 rules.
 */
export interface Adapter2014Report {
  packId: string;
  convertedCount: number;
  warnings: string[];
  appliedRules: string[];
}
