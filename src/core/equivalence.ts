import type { MealyMachine, MooreMachine } from './types'
import { mealyIndex, mooreIndex, runMealy, runMoore } from './simulate'

export function* allStrings(alphabet: string[], maxLen: number): Generator<string[]> {
  let layer: string[][] = [[]]
  yield []
  for (let n = 1; n <= maxLen; n++) {
    const next: string[][] = []
    for (const s of layer) for (const a of alphabet) next.push([...s, a])
    for (const s of next) yield s
    layer = next
  }
}

export interface EquivalenceReport {
  ok: boolean
  checked: number
  truncated: boolean
  counterexample?: { input: string[]; left: string[]; right: string[] }
}

const LIMIT = 300_000
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])

function compare(
  alphabet: string[],
  maxLen: number,
  left: (w: string[]) => string[],
  right: (w: string[]) => string[],
): EquivalenceReport {
  let checked = 0
  for (const w of allStrings(alphabet, maxLen)) {
    if (checked >= LIMIT) return { ok: true, checked, truncated: true }
    const l = left(w)
    const r = right(w)
    checked++
    if (!same(l, r)) return { ok: false, checked, truncated: false, counterexample: { input: w, left: l, right: r } }
  }
  return { ok: true, checked, truncated: false }
}

/** Mealy output on w must equal the Moore output on w without its first symbol. */
export function compareMealyMoore(me: MealyMachine, mo: MooreMachine, maxLen: number): EquivalenceReport {
  const mi = mealyIndex(me)
  const oi = mooreIndex(mo)
  return compare(
    me.inputAlphabet,
    maxLen,
    (w) => runMealy(me, w, mi).outputs,
    (w) => runMoore(mo, w, oi).outputs.slice(1),
  )
}

export function compareMealyMealy(a: MealyMachine, b: MealyMachine, maxLen: number): EquivalenceReport {
  const ai = mealyIndex(a)
  const bi = mealyIndex(b)
  return compare(a.inputAlphabet, maxLen, (w) => runMealy(a, w, ai).outputs, (w) => runMealy(b, w, bi).outputs)
}

/** Moore machines are compared ignoring the first output (it only encodes the start state). */
export function compareMooreMoore(a: MooreMachine, b: MooreMachine, maxLen: number): EquivalenceReport {
  const ai = mooreIndex(a)
  const bi = mooreIndex(b)
  return compare(
    a.inputAlphabet,
    maxLen,
    (w) => runMoore(a, w, ai).outputs.slice(1),
    (w) => runMoore(b, w, bi).outputs.slice(1),
  )
}
