import type { MealyMachine, MooreMachine, Table } from './types'

const mark = (m: { startState: string }, s: string) => (s === m.startState ? `→ ${s}` : s)

export function mealyTables(m: MealyMachine): Table[] {
  const get = (s: string, a: string) => m.transitions.find((t) => t.from === s && t.input === a)
  return [
    {
      caption: 'Transition & output table (next state / output)',
      headers: ['State', ...m.inputAlphabet],
      rows: m.states.map((s) => [
        mark(m, s),
        ...m.inputAlphabet.map((a) => {
          const t = get(s, a)
          return t ? `${t.to} / ${t.output}` : '—'
        }),
      ]),
    },
    {
      caption: 'Next-state table δ',
      headers: ['δ', ...m.inputAlphabet],
      rows: m.states.map((s) => [mark(m, s), ...m.inputAlphabet.map((a) => get(s, a)?.to ?? '—')]),
    },
    {
      caption: 'Output table λ',
      headers: ['λ', ...m.inputAlphabet],
      rows: m.states.map((s) => [mark(m, s), ...m.inputAlphabet.map((a) => get(s, a)?.output ?? '—')]),
    },
  ]
}

export function mooreTables(m: MooreMachine): Table[] {
  const get = (s: string, a: string) => m.transitions.find((t) => t.from === s && t.input === a)
  return [
    {
      caption: 'Transition table with output column',
      headers: ['State', ...m.inputAlphabet, 'Output λ(q)'],
      rows: m.states.map((s) => [
        mark(m, s),
        ...m.inputAlphabet.map((a) => get(s, a)?.to ?? '—'),
        m.stateOutput[s] ?? '—',
      ]),
    },
  ]
}

const q = (c: string) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)
export function tableToCsv(t: Table): string {
  return [t.headers, ...t.rows].map((r) => r.map(q).join(',')).join('\n')
}
