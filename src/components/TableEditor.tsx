import type { Draft } from '../core/draft'
import type { ValidationIssue } from '../core/validate'
import { tkey } from '../core/types'
import * as ops from '../utils/draftOps'

interface Props { draft: Draft; onChange: (d: Draft) => void; issues: ValidationIssue[] }

function ChipList({ label, items, onAdd, onRename, onRemove, invalid, min = 1 }: {
  label: string; items: string[]; onAdd: () => void; onRename: (from: string, to: string) => void
  onRemove: (x: string) => void; invalid: boolean; min?: number
}) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-mute">{label}</div>
      <div className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <span key={i} className={`inline-flex items-center overflow-hidden rounded-lg border bg-surface ${invalid ? 'border-bad' : 'border-line'}`}>
            <input
              key={it}
              defaultValue={it}
              aria-label={`${label} ${i + 1}`}
              className="w-14 bg-transparent px-2 py-1 text-center font-mono text-sm outline-none focus:bg-brand/10"
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (v === it) return
                if (v === '' || items.includes(v)) e.target.value = it
                else onRename(it, v)
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
            <button
              className="px-1.5 py-1 text-mute hover:bg-bad/15 hover:text-bad disabled:opacity-30"
              disabled={items.length <= min}
              onClick={() => onRemove(it)}
              aria-label={`Remove ${it}`}
              title={`Remove ${it}`}
            >
              ×
            </button>
          </span>
        ))}
        <button className="btn-sm" onClick={onAdd} aria-label={`Add ${label.toLowerCase()}`}>+ add</button>
      </div>
    </div>
  )
}

export function TableEditor({ draft: d, onChange, issues }: Props) {
  const mealy = d.kind === 'mealy'
  const cellIssue = (s: string, a: string) => issues.find((i) => i.cell && i.cell.state === s && i.cell.input === a)
  const stateIssue = (s: string) => issues.find((i) => i.state === s)
  const fieldBad = (f: string) => issues.some((i) => i.field === f)
  const opts = (vals: string[]) => (
    <>
      <option value="">—</option>
      {vals.map((v) => <option key={v} value={v}>{v}</option>)}
    </>
  )

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <ChipList label="States" items={d.states} invalid={fieldBad('states')} onAdd={() => onChange(ops.addState(d))}
          onRename={(a, b) => onChange(ops.renameState(d, a, b))} onRemove={(s) => onChange(ops.removeState(d, s))} />
        <ChipList label="Input symbols" items={d.inputs} invalid={fieldBad('inputAlphabet')} onAdd={() => onChange(ops.addInput(d))}
          onRename={(a, b) => onChange(ops.renameInput(d, a, b))} onRemove={(s) => onChange(ops.removeInput(d, s))} />
        <ChipList label="Output symbols" items={d.outputs} invalid={fieldBad('outputAlphabet')} onAdd={() => onChange(ops.addOutput(d))}
          onRename={(a, b) => onChange(ops.renameOutput(d, a, b))} onRemove={(s) => onChange(ops.removeOutput(d, s))} />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <span className="font-semibold">Start state</span>
        <select className={`field ${fieldBad('startState') ? 'border-bad' : ''}`} value={d.start} onChange={(e) => onChange({ ...d, start: e.target.value })}>
          {d.states.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse font-mono text-sm">
          <caption className="sr-only">Transition table editor</caption>
          <thead>
            <tr className="bg-surface2">
              <th scope="col" className="px-3 py-2 text-left">State</th>
              {d.inputs.map((a) => (
                <th key={a} scope="col" className="border-l border-line px-3 py-2 text-left">
                  on <span className="rounded bg-brand/15 px-1.5">{a}</span>
                  <span className="ml-1 text-xs font-normal text-mute">{mealy ? 'next / out' : 'next'}</span>
                </th>
              ))}
              {!mealy && <th scope="col" className="border-l border-line px-3 py-2 text-left">Output λ(q)</th>}
            </tr>
          </thead>
          <tbody>
            {d.states.map((s) => (
              <tr key={s} className="border-t border-line">
                <th scope="row" className="px-3 py-2 text-left font-semibold">
                  {s === d.start && <span title="start state" aria-label="start state" className="mr-1 text-brand">→</span>}
                  {s}
                </th>
                {d.inputs.map((a) => {
                  const c = d.cells[tkey(s, a)] ?? { to: '', out: '' }
                  const bad = cellIssue(s, a)
                  return (
                    <td key={a} className={`border-l border-line px-2 py-1.5 ${bad ? 'bg-bad/10' : ''}`}>
                      <div className="flex items-center gap-1">
                        <select aria-label={`Next state from ${s} on ${a}`} aria-invalid={!!bad} title={bad?.message}
                          className={`field ${bad ? 'border-bad ring-1 ring-bad' : ''}`} value={c.to}
                          onChange={(e) => onChange(ops.setCell(d, s, a, { to: e.target.value }))}>
                          {opts(d.states)}
                        </select>
                        {mealy && (
                          <>
                            <span className="text-mute">/</span>
                            <select aria-label={`Output of ${s} on ${a}`} aria-invalid={!!bad}
                              className={`field ${bad ? 'border-bad ring-1 ring-bad' : ''}`} value={c.out}
                              onChange={(e) => onChange(ops.setCell(d, s, a, { out: e.target.value }))}>
                              {opts(d.outputs)}
                            </select>
                          </>
                        )}
                        {bad && <span aria-hidden className="text-bad" title={bad.message}>⚠</span>}
                      </div>
                    </td>
                  )
                })}
                {!mealy && (
                  <td className={`border-l border-line px-2 py-1.5 ${stateIssue(s) ? 'bg-bad/10' : ''}`}>
                    <div className="flex items-center gap-1">
                      <select aria-label={`Output of state ${s}`} aria-invalid={!!stateIssue(s)} title={stateIssue(s)?.message}
                        className={`field ${stateIssue(s) ? 'border-bad ring-1 ring-bad' : ''}`} value={d.stateOutput[s] ?? ''}
                        onChange={(e) => onChange({ ...d, stateOutput: { ...d.stateOutput, [s]: e.target.value } })}>
                        {opts(d.outputs)}
                      </select>
                      {stateIssue(s) && <span aria-hidden className="text-bad">⚠</span>}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
