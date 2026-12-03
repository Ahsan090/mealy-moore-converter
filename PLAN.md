# PLAN — Mealy ⇄ Moore Converter (CSC205)

## Architecture
- **Vite + React + TypeScript + Tailwind (v3) + Framer Motion + KaTeX + Vitest**; no backend, static build.
- `src/core` — pure TS, no UI: types, validator, `mealyToMoore`, `mooreToMealy` (both return result + ordered `Step[]` + mapping), `simulate`, `equivalence`, `formal` (LaTeX), `tables`, `random`, `draft` (editor model ⇄ machine).
- `src/components` — table editor, tables, hand-built SVG diagram (curved edges, self loops, multi-label edges, start arrow), stepper, mapping, verification (+simulation animation), exports (PNG/SVG/CSV/print-to-PDF), KaTeX wrapper, hero/learn panel.
- `src/data` — presets. `src/utils` — download/export helpers. `tests/` — Vitest.

## Milestones
1. Core logic + tests green (≥10 machines per direction, validator, property tests).
2. UI: editor → tables/formal → diagrams → stepper → verification → exports → polish/dark mode.
3. Browser check both directions on all presets; lint, typecheck, build; README.

## Decisions
- Diagram is hand-built SVG (self-contained export, full control of loops/curves).
- The visual (drag-to-connect) editor is the optional nice-to-have and is left out; the table editor is complete.
- Live conversion: result recomputes whenever the input machine is valid.
