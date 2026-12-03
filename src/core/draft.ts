import type { MealyMachine, MooreMachine } from './types'
import { tkey } from './types'

/** Editable (possibly incomplete) machine used by the table editor. */
export interface Draft {
  kind: 'mealy' | 'moore'
  states: string[]
  inputs: string[]
  outputs: string[]
  start: string
  /** key "state|input" -> next state and (Mealy only) output */
  cells: Record<string, { to: string; out: string }>
  stateOutput: Record<string, string>
}

export function draftToMealy(d: Draft): MealyMachine {
  const transitions = d.states.flatMap((from) =>
    d.inputs.flatMap((input) => {
      const c = d.cells[tkey(from, input)]
      return c && c.to !== '' ? [{ from, input, to: c.to, output: c.out }] : []
    }),
  )
  return { states: d.states, inputAlphabet: d.inputs, outputAlphabet: d.outputs, startState: d.start, transitions }
}

export function draftToMoore(d: Draft): MooreMachine {
  const transitions = d.states.flatMap((from) =>
    d.inputs.flatMap((input) => {
      const c = d.cells[tkey(from, input)]
      return c && c.to !== '' ? [{ from, input, to: c.to }] : []
    }),
  )
  return {
    states: d.states,
    inputAlphabet: d.inputs,
    outputAlphabet: d.outputs,
    startState: d.start,
    stateOutput: { ...d.stateOutput },
    transitions,
  }
}

export function mealyToDraft(m: MealyMachine): Draft {
  return {
    kind: 'mealy',
    states: [...m.states],
    inputs: [...m.inputAlphabet],
    outputs: [...m.outputAlphabet],
    start: m.startState,
    cells: Object.fromEntries(m.transitions.map((t) => [tkey(t.from, t.input), { to: t.to, out: t.output }])),
    stateOutput: {},
  }
}

export function mooreToDraft(m: MooreMachine): Draft {
  return {
    kind: 'moore',
    states: [...m.states],
    inputs: [...m.inputAlphabet],
    outputs: [...m.outputAlphabet],
    start: m.startState,
    cells: Object.fromEntries(m.transitions.map((t) => [tkey(t.from, t.input), { to: t.to, out: '' }])),
    stateOutput: { ...m.stateOutput },
  }
}

/** Parses exported JSON; throws a readable Error when the shape is wrong. */
export function parseMachineJson(text: string): { kind: 'mealy'; machine: MealyMachine } | { kind: 'moore'; machine: MooreMachine } {
  let j: unknown
  try {
    j = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const o = j as Record<string, unknown>
  const arr = (k: string) => {
    if (!Array.isArray(o?.[k])) throw new Error(`Missing list "${k}" in the JSON.`)
    return (o[k] as unknown[]).map(String)
  }
  const base = {
    states: arr('states'),
    inputAlphabet: arr('inputAlphabet'),
    outputAlphabet: arr('outputAlphabet'),
    startState: String(o.startState ?? ''),
  }
  if (!Array.isArray(o.transitions)) throw new Error('Missing list "transitions" in the JSON.')
  const tr = o.transitions as Record<string, unknown>[]
  if (o.stateOutput && typeof o.stateOutput === 'object') {
    return {
      kind: 'moore',
      machine: {
        ...base,
        stateOutput: Object.fromEntries(Object.entries(o.stateOutput as object).map(([k, v]) => [k, String(v)])),
        transitions: tr.map((t) => ({ from: String(t.from), input: String(t.input), to: String(t.to) })),
      },
    }
  }
  return {
    kind: 'mealy',
    machine: {
      ...base,
      transitions: tr.map((t) => ({
        from: String(t.from),
        input: String(t.input),
        to: String(t.to),
        output: String(t.output ?? ''),
      })),
    },
  }
}
