import type { MealyMachine, MooreMachine } from '../core/types'
import { tkey } from '../core/types'

export interface GNode { id: string; sub?: string; start: boolean; fresh: boolean }
export interface GEdgeLabel { text: string; key: string }
export interface GEdge { from: string; to: string; labels: GEdgeLabel[] }
export interface GraphModel { kind: 'mealy' | 'moore'; nodes: GNode[]; edges: GEdge[] }

function group(items: { from: string; to: string; text: string; key: string }[]): GEdge[] {
  const map = new Map<string, GEdge>()
  for (const it of items) {
    const k = `${it.from}\u0000${it.to}`
    if (!map.has(k)) map.set(k, { from: it.from, to: it.to, labels: [] })
    map.get(k)!.labels.push({ text: it.text, key: it.key })
  }
  return [...map.values()]
}

export function mealyModel(m: MealyMachine, fresh: Set<string> = new Set()): GraphModel {
  return {
    kind: 'mealy',
    nodes: m.states.map((s) => ({ id: s, start: s === m.startState, fresh: fresh.has(s) })),
    edges: group(
      m.transitions.map((t) => ({ from: t.from, to: t.to, text: `${t.input}/${t.output}`, key: tkey(t.from, t.input) })),
    ),
  }
}

export function mooreModel(m: MooreMachine, fresh: Set<string> = new Set()): GraphModel {
  return {
    kind: 'moore',
    nodes: m.states.map((s) => ({ id: s, sub: m.stateOutput[s], start: s === m.startState, fresh: fresh.has(s) })),
    edges: group(m.transitions.map((t) => ({ from: t.from, to: t.to, text: t.input, key: tkey(t.from, t.input) }))),
  }
}

export interface Pt { x: number; y: number }

/** Start state on the left, the rest on a circle in breadth-first order. */
export function layout(model: GraphModel): { pos: Record<string, Pt>; angle: Record<string, number>; box: { x: number; y: number; w: number; h: number } } {
  const ids = model.nodes.map((n) => n.id)
  const start = model.nodes.find((n) => n.start)?.id ?? ids[0]
  const adj = new Map<string, string[]>(ids.map((i) => [i, []]))
  for (const e of model.edges) adj.get(e.from)?.push(e.to)
  const order: string[] = []
  const seen = new Set<string>()
  const visit = (s: string) => {
    if (!s || seen.has(s)) return
    const q = [s]
    seen.add(s)
    while (q.length) {
      const c = q.shift()!
      order.push(c)
      for (const n of adj.get(c) ?? []) if (!seen.has(n)) {
          seen.add(n)
          q.push(n)
        }
    }
  }
  visit(start)
  for (const i of ids) visit(i)

  const n = order.length
  const pos: Record<string, Pt> = {}
  const angle: Record<string, number> = {}
  const R = n <= 1 ? 0 : Math.max(125, 100 / (2 * Math.sin(Math.PI / n)))
  order.forEach((id, i) => {
    const a = Math.PI + (2 * Math.PI * i) / Math.max(n, 1)
    pos[id] = { x: R * Math.cos(a), y: R * Math.sin(a) }
    angle[id] = n <= 1 ? -Math.PI / 2 : a
  })
  const pad = 120
  const box = { x: -R - pad - 20, y: -R - pad, w: 2 * R + 2 * pad + 20, h: 2 * R + 2 * pad }
  return { pos, angle, box }
}
