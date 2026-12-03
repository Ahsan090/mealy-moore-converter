import type { Conversion, MealyMachine, Mapping, MooreMachine, Step } from './types'
import { tkey } from './types'

export function mooreToMealy(m: MooreMachine): Conversion<MooreMachine, MealyMachine> {
  const next = new Map(m.transitions.map((t) => [tkey(t.from, t.input), t.to]))
  const transitions = m.states.flatMap((s) =>
    m.inputAlphabet.map((a) => {
      const to = next.get(tkey(s, a))!
      return { from: s, input: a, to, output: m.stateOutput[to] }
    }),
  )
  const result: MealyMachine = {
    states: [...m.states],
    inputAlphabet: [...m.inputAlphabet],
    outputAlphabet: [...m.outputAlphabet],
    startState: m.startState,
    transitions,
  }
  const steps: Step[] = []

  steps.push({
    id: 'outputs',
    title: 'Step 1 — Output of each transition = Moore output of its target',
    explanation:
      'In a Mealy machine the output sits on the transition. For every transition δ(q, a) = p we define λ′(q, a) = λ(p), the Moore output of the destination state p. ' +
      'Intuitively: a Moore machine prints λ(p) the moment it enters p, which is exactly what the Mealy transition prints while taking the edge.',
    tables: [
      {
        headers: ['State', 'Input', 'Next state', 'Moore output of next state', 'Mealy output λ′'],
        rows: transitions.map((t) => [t.from, t.input, t.to, `λ(${t.to}) = ${m.stateOutput[t.to]}`, t.output]),
      },
    ],
    highlight: { srcStates: m.states, resStates: m.states },
  })

  const mapTrans: Mapping['transitions'] = []
  for (const s of m.states) {
    const rows = m.inputAlphabet.map((a) => {
      const t = transitions.find((x) => x.from === s && x.input === a)!
      mapTrans.push({
        src: tkey(s, a),
        dst: tkey(s, a),
        srcLabel: `${s} —${a}→ ${t.to}  (λ(${t.to}) = ${t.output})`,
        dstLabel: `${s} —${a}/${t.output}→ ${t.to}`,
      })
      return [`${s} —${a}→ ${t.to}`, `λ(${t.to}) = ${t.output}`, `${s} —${a}/${t.output}→ ${t.to}`]
    })
    steps.push({
      id: `trans-${s}`,
      title: `Step 1 — Transitions leaving ${s}`,
      explanation: `Label every edge leaving ${s} with the Moore output of the state it points to.`,
      tables: [{ headers: ['Moore transition', 'Output of target', 'Mealy transition'], rows }],
      highlight: {
        srcStates: [s],
        srcTransitions: m.inputAlphabet.map((a) => tkey(s, a)),
        resStates: [s],
        resTransitions: m.inputAlphabet.map((a) => tkey(s, a)),
      },
    })
  }

  steps.push({
    id: 'keep',
    title: 'Step 2 — Keep the states, drop the output column',
    explanation:
      `The Mealy machine has the same state set (${m.states.length} states) and the same start state ${m.startState}. ` +
      'The per-state output function λ: Q → Δ is replaced by λ′: Q × Σ → Δ, so the output column disappears.',
    tables: [],
    highlight: { srcStates: [m.startState], resStates: [m.startState] },
  })

  steps.push({
    id: 'note',
    title: 'Step 3 — The one-symbol difference',
    explanation:
      'Remember: on an input of length n a Moore machine emits n + 1 symbols (it also outputs λ(q0) before reading anything). ' +
      `The Mealy machine emits n symbols. The Mealy output equals the Moore output without its first symbol, "${m.stateOutput[m.startState]}" here.`,
    tables: [],
    highlight: { srcStates: [m.startState], resStates: [m.startState] },
  })

  steps.push({
    id: 'final',
    title: 'Step 4 — The resulting Mealy machine',
    explanation: 'Each cell shows next state / output.',
    tables: [
      {
        headers: ['State', ...m.inputAlphabet.map((a) => `δ/λ′(·, ${a})`)],
        rows: m.states.map((s) => [
          s,
          ...m.inputAlphabet.map((a) => {
            const t = transitions.find((x) => x.from === s && x.input === a)!
            return `${t.to} / ${t.output}`
          }),
        ]),
      },
    ],
    highlight: { resStates: m.states },
  })

  const mapping: Mapping = { states: m.states.map((s) => ({ old: s, new: [s] })), transitions: mapTrans }
  return { source: m, result, steps, mapping, removed: [] }
}
