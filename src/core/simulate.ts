import type { MealyMachine, MooreMachine } from './types'

export interface ParsedInput { symbols: string[]; invalid?: string }

/** Parses "0110" (single-char alphabets) or "a b, c" (multi-char alphabets). */
export function parseInput(text: string, alphabet: string[]): ParsedInput {
  const t = text.trim()
  if (t === '') return { symbols: [] }
  const symbols = alphabet.every((s) => s.length === 1) ? [...t.replace(/[\s,]/g, '')] : t.split(/[\s,]+/)
  const bad = symbols.find((s) => !alphabet.includes(s))
  return bad === undefined ? { symbols } : { symbols, invalid: bad }
}

export interface Run { states: string[]; outputs: string[]; edges: string[] }
/** Mealy: outputs has n entries. Moore: states and outputs have n+1 entries (first is lambda(q0)). */

export function mealyIndex(m: MealyMachine) {
  const map = new Map<string, { to: string; output: string }>()
  for (const t of m.transitions) map.set(`${t.from}|${t.input}`, { to: t.to, output: t.output })
  return map
}
export function mooreIndex(m: MooreMachine) {
  const map = new Map<string, string>()
  for (const t of m.transitions) map.set(`${t.from}|${t.input}`, t.to)
  return map
}

export function runMealy(m: MealyMachine, input: string[], idx = mealyIndex(m)): Run {
  const states = [m.startState]
  const outputs: string[] = []
  const edges: string[] = []
  let q = m.startState
  for (const a of input) {
    const t = idx.get(`${q}|${a}`)
    if (!t) throw new Error(`No transition from ${q} on ${a}`)
    edges.push(`${q}|${a}`)
    outputs.push(t.output)
    q = t.to
    states.push(q)
  }
  return { states, outputs, edges }
}

export function runMoore(m: MooreMachine, input: string[], idx = mooreIndex(m)): Run {
  const states = [m.startState]
  const outputs = [m.stateOutput[m.startState]]
  const edges: string[] = []
  let q = m.startState
  for (const a of input) {
    const to = idx.get(`${q}|${a}`)
    if (to === undefined) throw new Error(`No transition from ${q} on ${a}`)
    edges.push(`${q}|${a}`)
    q = to
    states.push(q)
    outputs.push(m.stateOutput[q])
  }
  return { states, outputs, edges }
}
