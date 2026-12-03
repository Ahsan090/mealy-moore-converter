import type { MealyMachine, MooreMachine } from './types'

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface RandOpts { states?: number; inputs?: number; outputs?: number }

function dims(rnd: () => number, o: RandOpts) {
  const n = o.states ?? 2 + Math.floor(rnd() * 4)
  const ni = o.inputs ?? 2 + (rnd() < 0.2 ? 1 : 0)
  const no = o.outputs ?? 2
  return {
    states: Array.from({ length: n }, (_, i) => `q${i}`),
    inputAlphabet: Array.from({ length: ni }, (_, i) => String(i)),
    outputAlphabet: Array.from({ length: no }, (_, i) => String(i)),
  }
}
const pick = <T,>(rnd: () => number, xs: T[]) => xs[Math.floor(rnd() * xs.length)]

export function randomMealy(seed = Math.floor(Math.random() * 2 ** 31), o: RandOpts = {}): MealyMachine {
  const rnd = mulberry32(seed)
  const d = dims(rnd, o)
  const transitions = d.states.flatMap((from) =>
    d.inputAlphabet.map((input) => ({ from, input, to: pick(rnd, d.states), output: pick(rnd, d.outputAlphabet) })),
  )
  return { ...d, startState: d.states[0], transitions }
}

export function randomMoore(seed = Math.floor(Math.random() * 2 ** 31), o: RandOpts = {}): MooreMachine {
  const rnd = mulberry32(seed)
  const d = dims(rnd, o)
  const transitions = d.states.flatMap((from) =>
    d.inputAlphabet.map((input) => ({ from, input, to: pick(rnd, d.states) })),
  )
  return {
    ...d,
    startState: d.states[0],
    stateOutput: Object.fromEntries(d.states.map((s) => [s, pick(rnd, d.outputAlphabet)])),
    transitions,
  }
}
