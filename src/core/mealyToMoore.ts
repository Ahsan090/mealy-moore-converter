import type { Conversion, MealyMachine, Mapping, MooreMachine, MooreTransition, Step } from './types'
import { tkey } from './types'

export interface MealyToMooreOptions {
  /** Output given to states with no incoming transitions and to a freshly created start state. */
  defaultOutput?: string
  /** Drop states that cannot be reached from the start state (default true). */
  removeUnreachable?: boolean
}

interface NewState { name: string; origin: string; out: string; fresh: boolean }

const arrow = (from: string, a: string, to: string) => `${from} —${a}→ ${to}`

export function mealyToMoore(
  m: MealyMachine,
  options: MealyToMooreOptions = {},
): Conversion<MealyMachine, MooreMachine> {
  const def = options.defaultOutput && m.outputAlphabet.includes(options.defaultOutput)
    ? options.defaultOutput
    : m.outputAlphabet[0]
  const removeUnreachable = options.removeUnreachable ?? true
  const steps: Step[] = []
  const order = (b: string) => m.outputAlphabet.indexOf(b)

  // ---- Step 1: incoming outputs
  const incomingTrans = new Map<string, typeof m.transitions>(m.states.map((s) => [s, []]))
  for (const t of m.transitions) incomingTrans.get(t.to)?.push(t)
  const incomingOuts = new Map<string, string[]>()
  for (const s of m.states) {
    const outs = [...new Set((incomingTrans.get(s) ?? []).map((t) => t.output))].sort((a, b) => order(a) - order(b))
    incomingOuts.set(s, outs)
  }
  steps.push({
    id: 'incoming',
    title: 'Step 1 — Collect the incoming outputs of every state',
    explanation:
      'A Moore machine attaches the output to a state, so a state must "know" which output was just produced when we arrive in it. ' +
      'For every state q we look at all transitions that enter q and write down the distinct Mealy outputs on them.',
    tables: [
      {
        headers: ['State', 'Incoming transitions', 'Distinct outputs'],
        rows: m.states.map((s) => [
          s,
          (incomingTrans.get(s) ?? []).map((t) => `${t.from} —${t.input}/${t.output}→`).join(', ') || '(none)',
          `{${incomingOuts.get(s)!.join(', ')}}`,
        ]),
      },
    ],
    highlight: { srcStates: m.states },
  })

  // ---- Step 2: split states
  const used = new Set<string>()
  const copies = new Map<string, NewState[]>()
  for (const s of m.states) {
    if ((incomingOuts.get(s)?.length ?? 0) <= 1) used.add(s)
  }
  const unique = (base: string) => {
    let n = base
    while (used.has(n)) n += "'"
    used.add(n)
    return n
  }
  for (const s of m.states) {
    const outs = incomingOuts.get(s)!
    if (outs.length === 0) copies.set(s, [{ name: s, origin: s, out: def, fresh: false }])
    else if (outs.length === 1) copies.set(s, [{ name: s, origin: s, out: outs[0], fresh: false }])
    else copies.set(s, outs.map((b) => ({ name: unique(`${s}_${b}`), origin: s, out: b, fresh: true })))
  }
  steps.push({
    id: 'split',
    title: 'Step 2 — Split states by incoming output',
    explanation:
      'A state with k different incoming outputs becomes k copies q_b, one for each output b; each copy gets Moore output b. ' +
      'A state with exactly one incoming output stays a single state with that output. ' +
      `A state with no incoming transitions gets one copy with the default output "${def}".`,
    tables: [
      {
        headers: ['Old state', 'Incoming outputs', 'New states (name / output)'],
        rows: m.states.map((s) => [
          s,
          `{${incomingOuts.get(s)!.join(', ')}}`,
          copies.get(s)!.map((c) => `${c.name} / ${c.out}`).join(',  '),
        ]),
      },
    ],
    highlight: {
      srcStates: m.states.filter((s) => copies.get(s)!.length > 1),
      resStates: m.states.flatMap((s) => (copies.get(s)!.length > 1 ? copies.get(s)!.map((c) => c.name) : [])),
    },
  })

  // ---- Step 3: start state
  const startOuts = incomingOuts.get(m.startState)!
  const all: NewState[] = m.states.flatMap((s) => copies.get(s)!)
  let startName: string
  let newStart: NewState | null = null
  let startText: string
  if (startOuts.length > 1) {
    newStart = { name: unique(`${m.startState}'`), origin: m.startState, out: def, fresh: true }
    all.unshift(newStart)
    startName = newStart.name
    startText =
      `The start state ${m.startState} is entered with different outputs ({${startOuts.join(', ')}}), so none of its copies is a natural start. ` +
      `We create a new start state ${startName}, a copy of ${m.startState} with the default output "${def}" (user-selectable).`
  } else if (startOuts.length === 1) {
    startName = copies.get(m.startState)![0].name
    startText =
      `The start state ${m.startState} is only entered with output "${startOuts[0]}", so it stays as the single state ${startName} (output ${startOuts[0]}) and becomes the start state. ` +
      'Its output is the extra first symbol, which is not part of the Mealy behaviour.'
  } else {
    startName = copies.get(m.startState)![0].name
    startText =
      `The start state ${m.startState} has no incoming transitions, so its single copy ${startName} already carries the default output "${def}" ` +
      'and serves as the start state; no additional state is needed.'
  }
  steps.push({
    id: 'start',
    title: 'Step 3 — Handle the start state',
    explanation:
      startText +
      ' Why? A Moore machine prints an output as soon as it is in a state, even on the empty string, so its output for an input of length n has length n + 1. ' +
      'The first symbol is just the output of the start state; the remaining n symbols match the Mealy output.',
    tables: [],
    highlight: { srcStates: [m.startState], resStates: [startName] },
  })

  // ---- Step 4: rebuild transitions
  const delta = new Map(m.transitions.map((t) => [tkey(t.from, t.input), t]))
  const find = (origin: string, out: string) => copies.get(origin)!.find((c) => c.out === out)!.name
  const newTrans: MooreTransition[] = []
  const mapTrans: Mapping['transitions'] = []
  for (const ns of all) {
    const rows: string[][] = []
    for (const a of m.inputAlphabet) {
      const t = delta.get(tkey(ns.origin, a))!
      const target = find(t.to, t.output)
      newTrans.push({ from: ns.name, input: a, to: target })
      rows.push([
        ns.name,
        a,
        `δ(${ns.origin}, ${a}) = ${t.to},  λ(${ns.origin}, ${a}) = ${t.output}`,
        arrow(ns.name, a, target),
      ])
      mapTrans.push({
        src: tkey(ns.origin, a),
        dst: tkey(ns.name, a),
        srcLabel: `${ns.origin} —${a}/${t.output}→ ${t.to}`,
        dstLabel: arrow(ns.name, a, target),
      })
    }
    steps.push({
      id: `rebuild-${ns.name}`,
      title: `Step 4 — Rebuild transitions of ${ns.name}`,
      explanation:
        `${ns.name} is a copy of ${ns.origin}, so it behaves like ${ns.origin}: for each input a, if δ(${ns.origin}, a) = p with output c, ` +
        `then ${ns.name} —a→ p_c, the copy of p whose Moore output is c.`,
      tables: [{ headers: ['New state', 'Input', 'Original Mealy transition', 'New Moore transition'], rows }],
      highlight: {
        srcStates: [ns.origin],
        srcTransitions: m.inputAlphabet.map((a) => tkey(ns.origin, a)),
        resStates: [ns.name],
        resTransitions: m.inputAlphabet.map((a) => tkey(ns.name, a)),
      },
    })
  }

  // ---- Step 5: unreachable
  const reach = new Set<string>([startName])
  const queue = [startName]
  while (queue.length) {
    const q = queue.shift()!
    for (const t of newTrans) if (t.from === q && !reach.has(t.to)) {
        reach.add(t.to)
        queue.push(t.to)
      }
  }
  const unreachable = all.filter((s) => !reach.has(s.name)).map((s) => s.name)
  const removed = removeUnreachable ? unreachable : []
  steps.push({
    id: 'prune',
    title: 'Step 5 — Remove unreachable states',
    explanation: !removeUnreachable
      ? 'Removal of unreachable states is switched off, so every generated state is kept.' +
        (unreachable.length ? ` (Unreachable: ${unreachable.join(', ')}.)` : '')
      : unreachable.length
        ? `Starting from ${startName}, these states can never be reached and are removed: ${unreachable.join(', ')}.`
        : `Every generated state is reachable from ${startName}; nothing is removed.`,
    tables: [],
    highlight: { resStates: [startName] },
  })

  const kept = all.filter((s) => !removed.includes(s.name))
  const keptNames = new Set(kept.map((s) => s.name))
  const result: MooreMachine = {
    states: kept.map((s) => s.name),
    inputAlphabet: [...m.inputAlphabet],
    outputAlphabet: [...m.outputAlphabet],
    startState: startName,
    stateOutput: Object.fromEntries(kept.map((s) => [s.name, s.out])),
    transitions: newTrans.filter((t) => keptNames.has(t.from) && keptNames.has(t.to)),
  }

  steps.push({
    id: 'final',
    title: 'Step 6 — The resulting Moore machine',
    explanation:
      `The Moore machine has ${result.states.length} state(s) (the Mealy machine had ${m.states.length}). ` +
      'For any input w, Moore output = (output of start state) followed by the Mealy output of w.',
    tables: [
      {
        headers: ['State', ...m.inputAlphabet.map((a) => `δ(·, ${a})`), 'Output λ'],
        rows: result.states.map((s) => [
          s,
          ...m.inputAlphabet.map((a) => result.transitions.find((t) => t.from === s && t.input === a)!.to),
          result.stateOutput[s],
        ]),
      },
    ],
    highlight: { resStates: result.states },
  })

  const mapping: Mapping = {
    states: m.states.map((s) => ({
      old: s,
      new: [...copies.get(s)!.map((c) => c.name), ...(newStart && newStart.origin === s ? [newStart.name] : [])].filter(
        (n) => keptNames.has(n),
      ),
    })),
    transitions: mapTrans.filter((t) => keptNames.has(t.dst.split('|')[0])),
  }

  return { source: m, result, steps, mapping, removed }
}
