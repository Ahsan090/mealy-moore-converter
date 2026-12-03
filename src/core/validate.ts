import type { MealyMachine, MooreMachine } from './types'

export interface ValidationIssue {
  message: string
  /** transition-table cell to highlight */
  cell?: { state: string; input: string }
  /** a state row to highlight */
  state?: string
  field?: 'states' | 'inputAlphabet' | 'outputAlphabet' | 'startState'
}

interface Common {
  states: string[]
  inputAlphabet: string[]
  outputAlphabet: string[]
  startState: string
  transitions: { from: string; input: string; to: string; output?: string }[]
}

function dupes(list: string[]): string[] {
  const seen = new Set<string>()
  const d = new Set<string>()
  for (const x of list) (seen.has(x) ? d : seen).add(x)
  return [...d]
}

function checkCommon(m: Common, isMealy: boolean): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const bad = /[|\s,]/
  if (m.states.length === 0) issues.push({ message: 'Add at least one state.', field: 'states' })
  if (m.inputAlphabet.length === 0)
    issues.push({ message: 'The input alphabet must contain at least one symbol.', field: 'inputAlphabet' })
  if (m.outputAlphabet.length === 0)
    issues.push({ message: 'The output alphabet must contain at least one symbol.', field: 'outputAlphabet' })
  for (const [name, list, field] of [
    ['State', m.states, 'states'],
    ['Input symbol', m.inputAlphabet, 'inputAlphabet'],
    ['Output symbol', m.outputAlphabet, 'outputAlphabet'],
  ] as const) {
    for (const x of list) {
      if (x === '' || bad.test(x))
        issues.push({ message: `${name} "${x}" is empty or contains a space, comma or "|".`, field })
    }
    for (const d of dupes(list)) issues.push({ message: `${name} "${d}" appears more than once.`, field })
  }
  if (m.states.length && !m.states.includes(m.startState))
    issues.push({ message: `The start state "${m.startState}" is not one of the states.`, field: 'startState' })

  const stateSet = new Set(m.states)
  const ins = new Set(m.inputAlphabet)
  const outs = new Set(m.outputAlphabet)
  const seen = new Map<string, number>()
  for (const t of m.transitions) {
    const cell = { state: t.from, input: t.input }
    if (!stateSet.has(t.from)) {
      issues.push({ message: `Transition from unknown state "${t.from}".`, cell })
      continue
    }
    if (!ins.has(t.input)) {
      issues.push({ message: `Input "${t.input}" (from ${t.from}) is not in the input alphabet.`, cell })
      continue
    }
    if (!stateSet.has(t.to))
      issues.push({ message: `δ(${t.from}, ${t.input}) goes to unknown state "${t.to}".`, cell })
    if (isMealy && !outs.has(t.output ?? ''))
      issues.push({
        message: `λ(${t.from}, ${t.input}) = "${t.output ?? ''}" is not in the output alphabet.`,
        cell,
      })
    const k = `${t.from}|${t.input}`
    seen.set(k, (seen.get(k) ?? 0) + 1)
  }
  for (const [k, n] of seen) {
    if (n > 1) {
      const [state, input] = k.split('|')
      issues.push({
        message: `Not deterministic: ${n} transitions from ${state} on ${input}. Exactly one is allowed.`,
        cell: { state, input },
      })
    }
  }
  for (const s of m.states)
    for (const a of m.inputAlphabet)
      if (!seen.has(`${s}|${a}`))
        issues.push({
          message: `Machine is incomplete: no transition from ${s} on ${a}.`,
          cell: { state: s, input: a },
        })
  return issues
}

export function validateMealy(m: MealyMachine): ValidationIssue[] {
  return checkCommon(m, true)
}

export function validateMoore(m: MooreMachine): ValidationIssue[] {
  const issues = checkCommon(m, false)
  const outs = new Set(m.outputAlphabet)
  for (const s of m.states) {
    const o = m.stateOutput[s]
    if (o === undefined || o === '') issues.push({ message: `State ${s} has no output.`, state: s })
    else if (!outs.has(o))
      issues.push({ message: `Output "${o}" of state ${s} is not in the output alphabet.`, state: s })
  }
  return issues
}
