import { useEffect, useMemo, useState } from 'react'
import type { MealyMachine, MooreMachine } from '../core/types'
import { compareMealyMoore } from '../core/equivalence'
import type { EquivalenceReport } from '../core/equivalence'
import { parseInput, runMealy, runMoore } from '../core/simulate'
import { Diagram } from './Diagram'
import { mealyModel, mooreModel } from '../utils/graph'

interface Props { mealy: MealyMachine; moore: MooreMachine; fresh: Set<string>; sourceIsMealy: boolean }

export function Verification({ mealy, moore, fresh, sourceIsMealy }: Props) {
  const [text, setText] = useState('1011')
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [n, setN] = useState(6)
  const [report, setReport] = useState<EquivalenceReport | null>(null)

  const parsed = useMemo(() => parseInput(text, mealy.inputAlphabet), [text, mealy.inputAlphabet])
  const runs = useMemo(() => {
    if (parsed.invalid !== undefined) return null
    return { me: runMealy(mealy, parsed.symbols), mo: runMoore(moore, parsed.symbols) }
  }, [parsed, mealy, moore])

  const len = parsed.symbols.length
  useEffect(() => setT(0), [text, mealy, moore])
  useEffect(() => setReport(null), [mealy, moore])
  useEffect(() => {
    if (!playing) return
    if (t >= len) return setPlaying(false)
    const id = setTimeout(() => setT((x) => x + 1), 900)
    return () => clearTimeout(id)
  }, [playing, t, len])

  const equal = runs ? runs.me.outputs.join(' ') === runs.mo.outputs.slice(1).join(' ') : false
  const srcModelM = useMemo(() => mealyModel(mealy, sourceIsMealy ? new Set() : fresh), [mealy, fresh, sourceIsMealy])
  const srcModelO = useMemo(() => mooreModel(moore, sourceIsMealy ? fresh : new Set()), [moore, fresh, sourceIsMealy])
  const at = Math.min(t, len)
  const act = (r: { states: string[]; edges: string[] }) => ({
    states: [r.states[at]],
    keys: at > 0 ? [r.edges[at - 1]] : [],
  })
  const aMe = runs ? act(runs.me) : { states: [], keys: [] }
  const aMo = runs ? act(runs.mo) : { states: [], keys: [] }

  const runAuto = () => setReport(compareMealyMoore(mealy, moore, n))
  const sym = (s: string[], dimFirst = false) => (
    <span className="font-mono text-lg tracking-wider">
      {s.length === 0 && <i className="text-mute">ε</i>}
      {s.map((x, i) => <span key={i} className={dimFirst && i === 0 ? 'mr-2 rounded bg-hi/30 px-1' : 'mr-1'} title={dimFirst && i === 0 ? 'Extra first output λ(q0): not produced by the Mealy machine' : undefined}>{x}</span>)}
    </span>
  )

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Input string <span className="font-normal text-mute">(symbols from {`{${mealy.inputAlphabet.join(', ')}}`})</span></span>
          <input
            className={`field w-full font-mono text-lg ${parsed.invalid !== undefined ? 'border-bad ring-1 ring-bad' : ''}`}
            value={text} onChange={(e) => setText(e.target.value)} aria-invalid={parsed.invalid !== undefined}
            aria-describedby="verify-msg" placeholder="e.g. 1011"
          />
        </label>
        <div id="verify-msg" role="status" aria-live="polite">
          {parsed.invalid !== undefined ? (
            <span className="badge border-bad text-bad">⚠ "{parsed.invalid}" is not an input symbol</span>
          ) : equal ? (
            <span className="badge border-good bg-good/10 text-good">✓ Equivalent</span>
          ) : (
            <span className="badge border-bad bg-bad/10 text-bad">✗ Mismatch</span>
          )}
        </div>
      </div>

      {runs && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface p-4">
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-mute">Mealy machine output ({len} symbols)</div>
              {sym(runs.me.outputs)}
              <div className="mt-2 text-xs text-mute">States: <span className="font-mono">{runs.me.states.join(' → ')}</span></div>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4">
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-mute">Moore machine output ({len + 1} symbols)</div>
              {sym(runs.mo.outputs, true)}
              <div className="mt-2 text-xs text-mute">States: <span className="font-mono">{runs.mo.states.join(' → ')}</span></div>
            </div>
          </div>
          <p className="text-sm text-mute">The Moore machine prints one extra symbol first (the output of its start state), highlighted above. Equivalence compares the Mealy output with the Moore output <em>without</em> that first symbol.</p>

          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full border-collapse font-mono text-sm">
              <thead className="bg-surface2">
                <tr>{['Step', 'Input', 'Mealy state', 'Mealy out', 'Moore state', 'Moore out'].map((h, i) => <th key={h} className={`px-3 py-1.5 text-left ${i ? 'border-l border-line' : ''}`}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {Array.from({ length: len + 1 }, (_, i) => (
                  <tr key={i} className={`border-t border-line ${i === at ? 'bg-hi/25 font-semibold' : ''}`}>
                    <td className="px-3 py-1">{i === at ? '▶ ' : ''}{i}</td>
                    <td className="border-l border-line px-3 py-1">{i === 0 ? 'ε' : parsed.symbols[i - 1]}</td>
                    <td className="border-l border-line px-3 py-1">{runs.me.states[i]}</td>
                    <td className="border-l border-line px-3 py-1">{i === 0 ? '—' : runs.me.outputs[i - 1]}</td>
                    <td className="border-l border-line px-3 py-1">{runs.mo.states[i]}</td>
                    <td className="border-l border-line px-3 py-1">{runs.mo.outputs[i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="mr-2 font-semibold">Simulation</span>
              <button className="btn" disabled={at === 0} onClick={() => (setPlaying(false), setT(at - 1))}>← Back</button>
              <button className="btn btn-primary" onClick={() => (at >= len ? (setT(0), setPlaying(true)) : setPlaying((p) => !p))}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
              <button className="btn" disabled={at >= len} onClick={() => (setPlaying(false), setT(at + 1))}>Step →</button>
              <span className="text-sm text-mute">after {at} of {len} symbols</span>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <Diagram compact hideTools model={sourceIsMealy ? srcModelM : srcModelO} title={sourceIsMealy ? 'Mealy (source)' : 'Moore (source)'} activeStates={(sourceIsMealy ? aMe : aMo).states} activeKeys={(sourceIsMealy ? aMe : aMo).keys} />
              <Diagram compact hideTools model={sourceIsMealy ? srcModelO : srcModelM} title={sourceIsMealy ? 'Moore (result)' : 'Mealy (result)'} activeStates={(sourceIsMealy ? aMo : aMe).states} activeKeys={(sourceIsMealy ? aMo : aMe).keys} />
            </div>
            <p className="mt-2 text-xs text-mute">The green ring marks the current state; the dashed thick arrow is the edge just taken.</p>
          </div>
        </>
      )}

      <div className="rounded-xl border border-line bg-surface p-4">
        <h3 className="mb-2 font-semibold">Auto-test</h3>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            Test all strings up to length{' '}
            <input type="number" min={0} max={12} value={n} onChange={(e) => setN(Math.max(0, Math.min(12, +e.target.value || 0)))} className="field w-20 font-mono" />
          </label>
          <button className="btn btn-primary" onClick={runAuto}>Run auto-test</button>
          <div role="status" aria-live="polite">
            {report && (report.ok ? (
              <span className="badge border-good bg-good/10 text-good">✓ Agree on all {report.checked.toLocaleString()} strings{report.truncated ? ' (stopped at the safety limit)' : ` (length ≤ ${n})`}</span>
            ) : (
              <span className="badge border-bad bg-bad/10 text-bad">✗ Differ on “{report.counterexample!.input.join('') || 'ε'}”: Mealy {report.counterexample!.left.join('')} vs Moore {report.counterexample!.right.join('')}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
