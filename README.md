# Mealy ⇄ Moore Machine Converter

A browser app for the CSC205 Theory of Automata project. Enter a Mealy machine and get the equivalent Moore machine, or the reverse — with every intermediate table, the formal definitions (KaTeX), state diagrams, an animated step-by-step walkthrough and an equivalence checker.

## Features
- **Both directions**, animated mode switch, 6 Mealy + 5 Moore presets (1's complement, "101" detector, parity, mod-3 counter, edge cases…), random valid machine, JSON import/export.
- **Table editor** with add/remove/rename of states and symbols (references update automatically), start-state picker, and validation (complete + deterministic, symbols in alphabets). Offending cells are outlined, marked ⚠ and explained.
- **Walkthrough**: Prev / Next / Play / Pause, speed slider, progress bar, arrow-key navigation. Each step has an explanation, its table, and highlights the matching states/transitions in both diagrams.
- **Formal expressions** `M = (Q, Σ, Δ, δ, λ, q₀)` for source and result, with the right λ type for each machine.
- **Tables** in textbook style (Mealy `next / output`, Moore with output column), each downloadable as CSV.
- **Diagrams**: hand-built SVG with curved edges, readable self-loops, merged multi-label edges, start arrow; Moore nodes show name over output. Export SVG / PNG.
- **Mapping view**: old state → new states, old transition → new transition; hover to highlight in the diagrams.
- **Verification**: type a string, see both machines' state paths and outputs, ✓ Equivalent / ✗ Mismatch (the Moore output's extra first symbol is shown and excluded), animated simulation on the diagrams, and an auto-test over all strings up to length N (default 6).
- **Export a solution**: "Print / PDF" produces a print layout (definitions, tables, diagrams, all steps, mapping); choose *Save as PDF* in the print dialog.
- Light/dark mode (remembered), colour-blind-safe palette (Okabe–Ito) where meaning is also carried by shape/dash/width, responsive layout, `prefers-reduced-motion` respected, keyboard accessible with ARIA labels.

## Run it
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest (core logic)
npm run lint
npm run typecheck
npm run build      # static site in dist/ (relative paths; host anywhere)
```

## Structure
```
src/core        pure TypeScript: types, validate, mealyToMoore, mooreToMealy (results + step logs + mapping),
                simulate, equivalence, formal (LaTeX), tables, random, draft (editor model)
src/components  editor, tables, SVG diagram, stepper, mapping, verification, print report
src/data        presets        src/utils  graph layout, exports, editor operations
tests/          Vitest suites (48 tests)
```

## Algorithms and design decisions
**Mealy → Moore**
1. Collect the distinct outputs on edges entering each state.
2. A state with k > 1 incoming outputs is split into `q_b` copies (Moore output b). One incoming output: the state keeps its name and gets that output. None: one copy with the **default output**.
3. Start state: if it is entered with several different outputs, a new start `q0′` (copy of q0) with the default output is created. If it has exactly one incoming output it simply becomes the start; if it has no incoming edges, its single copy already carries the default output, so no extra state is created (the result is identical and smaller than adding a redundant copy).
4. Each copy `q_b` gets `q_b —a→ p_c` whenever δ(q,a)=p with output c.
5. Unreachable states are removed (toggle, default **on**); removed states are listed.

The **default output** is user-selectable (default: first output symbol) and is used for no-incoming-edge states and for `q0′`. It only affects the Moore machine's extra first output, never the equivalence.

**Moore → Mealy**: λ′(q,a) = λ(δ(q,a)); same states and start state; the output column is dropped.

**Equivalence**: Moore output on w has length |w|+1; it equals λ(q0) followed by the Mealy output. Machines are equivalent when the Mealy output equals the Moore output without its first symbol. Round trips are tested on random machines up to length 8 (Moore machines are compared ignoring the first output because Mealy→Moore picks a default for it).

**Assumptions**
- Symbols are non-empty strings without spaces, commas or `|`. Input strings are read character by character when all symbols are single characters, otherwise separated by spaces/commas.
- The optional drag-to-connect **visual editor was not built**; the table editor is complete and the diagram updates live from it.
- PDF export uses the browser's print-to-PDF rather than a bundled PDF library, keeping the app dependency-light and the output selectable text.
- Diagram layout puts the start state on the left and the other states on a circle in BFS order; very large machines (>12 states) stay correct but get crowded.
