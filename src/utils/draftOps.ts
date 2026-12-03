import type { Draft } from '../core/draft'
import { tkey } from '../core/types'

const clone = (d: Draft): Draft => ({
  ...d,
  states: [...d.states],
  inputs: [...d.inputs],
  outputs: [...d.outputs],
  cells: Object.fromEntries(Object.entries(d.cells).map(([k, v]) => [k, { ...v }])),
  stateOutput: { ...d.stateOutput },
})

function fresh(prefix: string, taken: string[], start = 0) {
  let i = start
  while (taken.includes(`${prefix}${i}`)) i++
  return `${prefix}${i}`
}

export function addState(d: Draft): Draft {
  const n = clone(d)
  const name = fresh('q', n.states, n.states.length)
  n.states.push(name)
  for (const a of n.inputs) n.cells[tkey(name, a)] = { to: name, out: n.outputs[0] ?? '' }
  n.stateOutput[name] = n.outputs[0] ?? ''
  if (!n.start) n.start = name
  return n
}

export function removeState(d: Draft, s: string): Draft {
  const n = clone(d)
  n.states = n.states.filter((x) => x !== s)
  for (const k of Object.keys(n.cells)) {
    if (k.startsWith(`${s}|`)) delete n.cells[k]
    else if (n.cells[k].to === s) n.cells[k].to = ''
  }
  delete n.stateOutput[s]
  if (n.start === s) n.start = n.states[0] ?? ''
  return n
}

export function renameState(d: Draft, from: string, to: string): Draft {
  if (from === to || to === '' || d.states.includes(to)) return d
  const n = clone(d)
  n.states = n.states.map((x) => (x === from ? to : x))
  const cells: Draft['cells'] = {}
  for (const [k, v] of Object.entries(n.cells)) {
    const [s, a] = k.split('|')
    cells[tkey(s === from ? to : s, a)] = { ...v, to: v.to === from ? to : v.to }
  }
  n.cells = cells
  if (n.stateOutput[from] !== undefined) {
    n.stateOutput[to] = n.stateOutput[from]
    delete n.stateOutput[from]
  }
  if (n.start === from) n.start = to
  return n
}

export function addInput(d: Draft): Draft {
  const n = clone(d)
  const name = fresh('', n.inputs, n.inputs.length)
  n.inputs.push(name)
  for (const s of n.states) n.cells[tkey(s, name)] = { to: s, out: n.outputs[0] ?? '' }
  return n
}

export function removeInput(d: Draft, a: string): Draft {
  const n = clone(d)
  n.inputs = n.inputs.filter((x) => x !== a)
  for (const k of Object.keys(n.cells)) if (k.endsWith(`|${a}`)) delete n.cells[k]
  return n
}

export function renameInput(d: Draft, from: string, to: string): Draft {
  if (from === to || to === '' || d.inputs.includes(to)) return d
  const n = clone(d)
  n.inputs = n.inputs.map((x) => (x === from ? to : x))
  const cells: Draft['cells'] = {}
  for (const [k, v] of Object.entries(n.cells)) {
    const [s, a] = k.split('|')
    cells[tkey(s, a === from ? to : a)] = v
  }
  n.cells = cells
  return n
}

export function addOutput(d: Draft): Draft {
  const n = clone(d)
  n.outputs.push(fresh('', n.outputs, n.outputs.length))
  return n
}

export function removeOutput(d: Draft, o: string): Draft {
  const n = clone(d)
  n.outputs = n.outputs.filter((x) => x !== o)
  for (const v of Object.values(n.cells)) if (v.out === o) v.out = ''
  for (const k of Object.keys(n.stateOutput)) if (n.stateOutput[k] === o) n.stateOutput[k] = ''
  return n
}

export function renameOutput(d: Draft, from: string, to: string): Draft {
  if (from === to || to === '' || d.outputs.includes(to)) return d
  const n = clone(d)
  n.outputs = n.outputs.map((x) => (x === from ? to : x))
  for (const v of Object.values(n.cells)) if (v.out === from) v.out = to
  for (const k of Object.keys(n.stateOutput)) if (n.stateOutput[k] === from) n.stateOutput[k] = to
  return n
}

export function setCell(d: Draft, s: string, a: string, patch: Partial<{ to: string; out: string }>): Draft {
  const n = clone(d)
  const k = tkey(s, a)
  n.cells[k] = { ...(n.cells[k] ?? { to: '', out: '' }), ...patch }
  return n
}
