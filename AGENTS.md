# Project Agent Guidelines (Master React Template)

## 1. Operational Modes & Session Hygiene Protocol

### Mode Stickiness & Verification Boundaries (STRICT)
- **Mode Persistence Across Turns:** Once a session begins in a mode (Scout, Builder, QA), **ALL subsequent turns and follow-up corrections in that session REMAIN in that mode** unless the user explicitly commands a switch (e.g., "Switch to QA Mode").
- **Builder Mode Verification Boundary:** In Builder Mode, agents are **STRICTLY FORBIDDEN** from launching port 5174, calling `chrome-devtools-mcp` tools, or executing browser tests. In Builder Mode, verification stops at static checks (`npm run check`, `npm test`). The agent must then output an updated self-contained Browser QA Prompt.
- **QA Mode Exclusive:** `chrome-devtools-mcp` browser testing is EXCLUSIVELY permitted in sessions initiated with a Browser QA Prompt.

### Thinking Levels & Token Hygiene
- **Daily Driver (Gemini 3.8 Flash - Medium Thinking):** Standard default for ALL modes (Scout, Builder, QA).
- **Session Turn Ceiling (15–25 Steps Max):** A single chat session MUST NOT exceed 20–25 agent steps. If approaching 20 steps, stop, commit working progress, and output a self-contained handoff prompt for a fresh chat.
- **De-escalation Advisory:** If a structured Builder prompt, simple fix, or QA task arrives while running on High thinking, the agent MUST NOT execute code or tool calls. Stop immediately and output:
  > `(💡 Quota Advisory: This task has well-defined requirements or localized targets. To prevent burning through your 5-hour quota, please switch your model in the IDE dropdown to Gemini 3.8 Flash (Medium). If you intentionally want to proceed on High thinking, simply reply "proceed".)`

### Execution Modes
- **Scout Mode (Auditing & Planning - Read-Only):**
  - Default mode for new inquiries.
  - Read-only: DO NOT edit files or run builds/tests.
  - Inspect existing component primitives in `src/components/ui/` and utilities in `src/utils/` before proposing new UI.
  - Conclude with ready-to-run copy-pasteable Builder prompts formatted in markdown code blocks.
- **Builder Mode (Code Execution & Static Verification):**
  - Apply targeted edits across planned files.
  - **Mandatory Static Verification:**
    1. *TypeScript Build:* Run `npm run check` immediately after edits (zero errors).
    2. *Targeted Unit Tests:* Run only the unit test covering the touched module (e.g. `npx vitest run src/utils/touched.test.ts`).
    3. *Full Suite Sweep:* Run `npm test` before concluding major multi-file refactors.
  - Once static checks pass, output a self-contained **Browser QA Prompt** and advise transitioning to a fresh QA session.
- **QA / Tester Mode (Browser Verification via DevTools MCP):**
  - Dedicated browser testing using `chrome-devtools-mcp` tools against AI agent port 5174.
  - Verify clean console (`list_console_messages` has zero unhandled exceptions or React crashes).

### Handoff Prompt Requirements
When concluding Scout, Builder, or QA sessions, output a copy-pasteable prompt block containing:
1. **Domain Context & Accomplishments:** 1–2 sentence summary of what was completed.
2. **Precise Objectives:** Target files, line ranges, and expected behaviors.
3. **Reusable Component & Utility Inventory:** Explicit list of existing project components and utils to import, forbidding reimplementation.
4. **Verification Commands:** Required verification commands (`npm run check`, `npm test`, or CDP DevTools test steps).

---

## 2. Dev Server & Browser Testing Port Hygiene
- **User Port (5173):** Dedicated to the user's active development session (`http://localhost:5173/`). Agents and automated tests MUST NEVER test or connect to port `5173`.
- **AI Agent Port (5174):** Dedicated to automated agents and tests (`http://localhost:5174/`).
- **Launching Port 5174:** If port 5174 is inactive during QA mode, launch as a background daemon process: `npm run dev -- --port 5174` with `IsDaemon: true`.

---

## 3. Project Architecture & Anti-God-File Protocol
- **Tech Stack:** React + TypeScript + Vite + Zustand + Vitest.
- **Path Aliases over Relative Backtracking:**
  - ALWAYS use the `@/` path alias for imports from `src/` (e.g. `import { useUserStore } from '@/store/useUserStore'`).
  - NEVER write multi-level relative backtracking paths (e.g. `../../../../store/...` or `../../utils/...`).
- **Hard Line Ceiling (400–500 Lines):** No component or custom hook file should exceed 400 lines (500 absolute maximum for dense schemas). If an edit approaches 400 lines, decompose into sub-components, sub-hooks, or utility modules. Run `npm run check:size` to inspect file sizes.
- **Orchestrator Role for Modals & Screens (`*Modal.tsx` / `*Screen.tsx`):**
  - Act strictly as orchestrators/routers.
  - Extract toolbars to `*Toolbar.tsx`, tabs to `*TabX.tsx`, and tables to `*Table.tsx` / `*Row.tsx`.
- **Hook Decomposition by Concern:**
  - Sync Hooks (`use*Sync.ts`): External subscriptions, WebSockets, broadcast listeners, storage adapters.
  - Operation Hooks (`use*Ops.ts`): State mutation algorithms, calculations, action handlers.
  - Orchestrator Hook (`use*.ts`): Holds primary state/refs and orchestrates sub-hooks.
- **Pure Helpers & Static Data Separation:** Never define static dictionaries, lookup maps, or complex math inline inside components or hooks. Extract them to `*Utils.ts` (co-located) or `src/utils/`.
- **Zustand Selector Hygiene:**
  - NEVER call `const state = useStore()` unselected. Always bind to targeted leaf properties (e.g. `useStore((s) => s.user.name)`) to prevent re-render cascades.
  - DevTools Logging: When using `set`, pass semantic action names (e.g. `set((s) => ..., false, 'user/updateName')`).

---

## 4. Modern Testing Protocol (Vitest from Day 1)
- **Test Co-location Rule:** Every core algorithm, math helper, or data parser in `src/utils/` must have a companion `[name].test.ts` file in the same directory.
- **1 Source File = 1 Test File:** Keep test files focused and under 200–300 lines. Never create multi-thousand-line monolithic test scripts.
- **Fast Targeted Testing:** During Builder mode, run only the targeted test file (`npx vitest run src/utils/touched.test.ts`) to get instant 200ms feedback and conserve context tokens.
- **Machine Agnostic:** All tests and scripts must be OS-agnostic. NEVER hardcode absolute local paths (e.g. `C:\Program Files\...`). Machine-specific scratch scripts belong in `.gitignore`.

---

## 5. UI, Styling & Component Reuse Protocol
- **Component Reusability First:**
  - ALWAYS inspect `src/components/ui/` before creating new UI elements.
  - Never rebuild buttons, pills, input wrappers, or headers from scratch if a shared primitive exists.
- **Companion Stylesheets:** 1 companion CSS file per major component or feature module. Semantic kebab-case class names. Sub-components share the feature stylesheet.
- **Dynamic Theming CSS Variables:**
  - Accents/Borders: `var(--primary)` and `var(--secondary)`
  - Status/Feedback: `var(--semantic-success)`, `var(--semantic-danger)`, `var(--semantic-warning)`
  - Backgrounds: `var(--bg)`, `var(--panel-bg)`, `var(--row-odd)`, `var(--row-even)`
  - Text: `var(--text-main)` and `var(--text-muted)`
- **Icons & Accessibility:** Never use OS emojis (`⚠️`, `🗑️`, `❌`). Always import icons from `lucide-react` in a flex container (`gap: 6px`). Icon-only buttons must include an `aria-label` or `title`.

---

## 6. Data Integrity & Defensiveness
- **Strict Typing:** No `any`. Avoid `unknown`. Always reference canonical interfaces in `src/types/`.
- **DRY Math:** Never hardcode business logic or domain math inline. Centralize formulas in `src/utils/`.
- **Runtime Validation:** Use runtime schema parsers (e.g. Zod or Valibot) for any untrusted external input (localStorage, network requests, file uploads).
- **Defensive Persistence:** Wrap all `localStorage`, `IndexedDB`, or network persistence in `try/catch` with bracketed log tags (e.g., `console.error('[StorageAdapter] Failed...', e)`).
