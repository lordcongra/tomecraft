# Tomecraft Architecture

Tomecraft is an offline-first 2024 D&D 5e character sheet, builder, active play tracker, and homebrew studio built with React, TypeScript, Vite, Zustand, Zod, and Vitest.

## Locked `src/` Directory Tree

```text
src/
├── styles/          # Design tokens (tokens.css) and global base rules (global.css)
├── types/           # Canonical TypeScript interfaces and domain unions (no `any`)
├── data/            # Pure static 2024 SRD / ruleset datasets & lookup tables
├── utils/           # Pure deterministic rules math, modifier resolution, Zod schemas & co-located *.test.ts
├── store/           # Zustand stores with targeted leaf selectors and try/catch storage adapters
├── components/
│   └── ui/          # Shared reusable UI primitives (buttons, pills, inputs, modals, headers)
└── features/
    ├── play/        # Active play sheet, HP/temp HP, conditions, rests, action economy
    ├── inspector/   # StatBreakdown provenance inspector & modifier trace viewer
    ├── build/       # Character builder, class levels, origin/feats, ASI, ability scores
    ├── homebrew/    # HomebrewPack editor & 2014-to-2024 adapter diagnostics
    ├── spells/      # Spellbook, preparation, slot tracking, concentration
    ├── inventory/   # Equipment, attunement, currency, encumbrance, weapon masteries
    └── dice/        # Dice roller, expression parser, roll log
```

## Separation & Hygiene Rules (`AGENTS.md`)

1. **Path Aliases:** Always import from `src/` using `@/` (e.g., `import type { Character } from '@/types'`). Never use multi-level relative backtracking (`../../`).
2. **File Size Ceiling:** Every `.ts`, `.tsx`, and `.css` file under `src/` must stay at or below **400 lines** (enforced by `npm run check:size`).
3. **Orchestrator Pattern:** `*Modal.tsx` and `*Screen.tsx` act strictly as orchestrators/routers, delegating toolbars (`*Toolbar.tsx`), tabs (`*TabX.tsx`), and tables (`*Table.tsx`, `*Row.tsx`) to focused sub-components.
4. **Hook Decomposition:** Split complex hooks into `use*Sync.ts` (storage/subscriptions), `use*Ops.ts` (mutations/math), and `use*.ts` (orchestrator).
5. **Pure Helpers & Testing:** Keep all rules math, modifier stacking, and data parsers in `src/utils/` with co-located `[name].test.ts` files.
6. **Zustand Selector Hygiene:** Always bind to targeted leaf selectors (`useStore((s) => s.field)`). Never call `useStore()` unselected. Pass semantic action names to `set(..., false, 'slice/action')`.
7. **Runtime Validation & Persistence:** Validate untrusted external inputs (localStorage, JSON imports, file uploads) with Zod schemas in `src/utils/`, and wrap persistence in `try/catch` with bracketed log tags.
8. **UI & Styling:** Reuse `src/components/ui/` primitives, use `lucide-react` icons (no OS emojis), and style exclusively with CSS variables from `src/styles/tokens.css`.
