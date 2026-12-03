import type { MealyMachine, MooreMachine } from './types'

export interface FormalPart { label: string; tex: string }

const esc = (s: string) =>
  s.replace(/[\\{}#$%&~^_]/g, (c) => (c === '\\' ? '\\backslash ' : c === '~' ? '\\sim ' : c === '^' ? '\\wedge ' : `\\${c}`))
const t = (s: string) => `\\mathtt{${esc(s)}}`
const set = (xs: string[]) => `\\{${xs.map(t).join(', ')}\\}`

function common(m: { states: string[]; inputAlphabet: string[]; outputAlphabet: string[]; startState: string }) {
  return [
    { label: 'States', tex: `Q = ${set(m.states)}` },
    { label: 'Input alphabet', tex: `\\Sigma = ${set(m.inputAlphabet)}` },
    { label: 'Output alphabet', tex: `\\Delta = ${set(m.outputAlphabet)}` },
    { label: 'Start state', tex: `q_0 = ${t(m.startState)}` },
  ]
}
const lines = (rows: string[]) => `\\begin{aligned}${rows.join(' \\\\ ')}\\end{aligned}`

export function mealyFormal(m: MealyMachine): FormalPart[] {
  return [
    { label: 'Definition', tex: 'M = (Q,\\ \\Sigma,\\ \\Delta,\\ \\delta,\\ \\lambda,\\ q_0)' },
    ...common(m),
    { label: 'Transition function', tex: `\\delta : Q \\times \\Sigma \\to Q \\qquad ${lines(m.transitions.map((x) => `\\delta(${t(x.from)}, ${t(x.input)}) &= ${t(x.to)}`))}` },
    { label: 'Output function', tex: `\\lambda : Q \\times \\Sigma \\to \\Delta \\qquad ${lines(m.transitions.map((x) => `\\lambda(${t(x.from)}, ${t(x.input)}) &= ${t(x.output)}`))}` },
  ]
}

export function mooreFormal(m: MooreMachine): FormalPart[] {
  return [
    { label: 'Definition', tex: 'M = (Q,\\ \\Sigma,\\ \\Delta,\\ \\delta,\\ \\lambda,\\ q_0)' },
    ...common(m),
    { label: 'Transition function', tex: `\\delta : Q \\times \\Sigma \\to Q \\qquad ${lines(m.transitions.map((x) => `\\delta(${t(x.from)}, ${t(x.input)}) &= ${t(x.to)}`))}` },
    { label: 'Output function', tex: `\\lambda : Q \\to \\Delta \\qquad ${lines(m.states.map((s) => `\\lambda(${t(s)}) &= ${t(m.stateOutput[s] ?? '?')}`))}` },
  ]
}
