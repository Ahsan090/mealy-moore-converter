export type Sym = string

export interface MealyTransition { from: string; input: Sym; to: string; output: Sym }
export interface MooreTransition { from: string; input: Sym; to: string }

export interface MealyMachine {
  states: string[]
  inputAlphabet: Sym[]
  outputAlphabet: Sym[]
  startState: string
  transitions: MealyTransition[]
}

export interface MooreMachine {
  states: string[]
  inputAlphabet: Sym[]
  outputAlphabet: Sym[]
  startState: string
  stateOutput: Record<string, Sym>
  transitions: MooreTransition[]
}

/** Transition identifier used for highlighting: "state|input". */
export const tkey = (state: string, input: string) => `${state}|${input}`

export interface Table {
  caption?: string
  headers: string[]
  rows: string[][]
  highlightRows?: number[]
}

export interface Highlight {
  srcStates?: string[]
  srcTransitions?: string[]
  resStates?: string[]
  resTransitions?: string[]
}

export interface Step {
  id: string
  title: string
  explanation: string
  tables: Table[]
  highlight: Highlight
}

export interface Mapping {
  states: { old: string; new: string[] }[]
  transitions: { src: string; dst: string; srcLabel: string; dstLabel: string }[]
}

export interface Conversion<S, R> {
  source: S
  result: R
  steps: Step[]
  mapping: Mapping
  removed: string[]
}
