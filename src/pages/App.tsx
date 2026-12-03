import { useEffect, useMemo, useRef, useState } from 'react'
import { LayoutGroup, MotionConfig, motion } from 'framer-motion'
import {
  draftToMealy, draftToMoore, mealyFormal, mealyTables, mealyToDraft, mealyToMoore, mooreFormal, mooreTables,
  mooreToDraft, mooreToMealy, parseMachineJson, randomMealy, randomMoore, validateMealy, validateMoore,
} from '../core'
import type { Draft, Highlight, MealyMachine, MooreMachine } from '../core'
import { mealyPresets, moorePresets } from '../data/presets'
import { ThemeContext } from '../components/theme'
import { TableEditor } from '../components/TableEditor'
import { Diagram, Legend } from '../components/Diagram'
import { DataTable } from '../components/DataTable'
import { FormalPanel } from '../components/FormalPanel'
import { Stepper } from '../components/Stepper'
import { MappingView } from '../components/Mapping'
import { Verification } from '../components/Verification'
import { Hero, Learn } from '../components/Intro'
import { PrintReport } from '../components/PrintReport'
import type { View } from '../components/PrintReport'
import { mealyModel, mooreModel } from '../utils/graph'
import { download } from '../utils/export'

type Mode = 'mealy' | 'moore'

function initialDark() {
  const saved = localStorage.getItem('theme')
  return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
}

const union = (a: string[] | undefined, b: string[] | undefined) => [...(a ?? []), ...(b ?? [])]

export default function App() {
  const [dark, setDark] = useState(initialDark)
  const [mode, setMode] = useState<Mode>('mealy')
  const [drafts, setDrafts] = useState<Record<Mode, Draft>>({
    mealy: mealyToDraft(mealyPresets[1].machine),
    moore: mooreToDraft(moorePresets[0].machine),
  })
  const [presetIdx, setPresetIdx] = useState<Record<Mode, number>>({ mealy: 1, moore: 0 })
  const [defaultOutput, setDefaultOutput] = useState('')
  const [removeUnreachable, setRemoveUnreachable] = useState(true)
  const [stepIndex, setStepIndex] = useState(0)
  const [hover, setHover] = useState<Highlight | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  const draft = drafts[mode]
  const setDraft = (d: Draft) => {
    setDrafts((x) => ({ ...x, [mode]: d }))
    setPresetIdx((x) => ({ ...x, [mode]: -1 }))
  }
  const loadDraft = (m: Mode, d: Draft, preset = -1) => {
    setDrafts((x) => ({ ...x, [m]: d }))
    setPresetIdx((x) => ({ ...x, [m]: preset }))
  }

  const machine = useMemo(() => (mode === 'mealy' ? draftToMealy(draft) : draftToMoore(draft)), [draft, mode])
  const issues = useMemo(
    () => (mode === 'mealy' ? validateMealy(machine as MealyMachine) : validateMoore(machine as MooreMachine)),
    [machine, mode],
  )
  const effDefault = draft.outputs.includes(defaultOutput) ? defaultOutput : draft.outputs[0]

  const view = useMemo<View | null>(() => {
    if (issues.length) return null
    if (mode === 'mealy') {
      const conv = mealyToMoore(machine as MealyMachine, { defaultOutput: effDefault, removeUnreachable })
      const fresh = new Set(conv.result.states.filter((s) => !conv.source.states.includes(s)))
      return {
        mealyToMoore: true, conv,
        srcModel: mealyModel(conv.source), resModel: mooreModel(conv.result, fresh),
        srcFormal: mealyFormal(conv.source), resFormal: mooreFormal(conv.result),
        srcTables: mealyTables(conv.source), resTables: mooreTables(conv.result),
      }
    }
    const conv = mooreToMealy(machine as MooreMachine)
    return {
      mealyToMoore: false, conv,
      srcModel: mooreModel(conv.source), resModel: mealyModel(conv.result),
      srcFormal: mooreFormal(conv.source), resFormal: mealyFormal(conv.result),
      srcTables: mooreTables(conv.source), resTables: mealyTables(conv.result),
    }
  }, [issues, machine, mode, effDefault, removeUnreachable])

  useEffect(() => setStepIndex(0), [view])

  const step = view ? view.conv.steps[Math.min(stepIndex, view.conv.steps.length - 1)] : null
  const hl = hover ?? step?.highlight ?? {}

  const exportJson = () => {
    download(`${mode}-machine.json`, JSON.stringify(machine, null, 2), 'application/json')
  }
  const onImport = async (f: File | undefined) => {
    if (!f) return
    try {
      const r = parseMachineJson(await f.text())
      setMode(r.kind)
      loadDraft(r.kind, r.kind === 'mealy' ? mealyToDraft(r.machine) : mooreToDraft(r.machine))
      setMessage({ ok: true, text: `Imported a ${r.kind === 'mealy' ? 'Mealy' : 'Moore'} machine from ${f.name}.` })
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const presets = mode === 'mealy' ? mealyPresets : moorePresets
  const sourceIsMealy = mode === 'mealy'
  const verifyProps = view && {
    mealy: (sourceIsMealy ? view.conv.source : view.conv.result) as MealyMachine,
    moore: (sourceIsMealy ? view.conv.result : view.conv.source) as MooreMachine,
    fresh: new Set(view.resModel.nodes.filter((n) => n.fresh).map((n) => n.id)),
  }

  const subnav = [['walk', 'Walkthrough'], ['formal', 'Formal'], ['tables', 'Tables'], ['mapping', 'Mapping'], ['verify', 'Verify']]

  return (
    <ThemeContext.Provider value={{ dark }}>
      <MotionConfig reducedMotion="user">
        <div className="no-print min-h-screen">
          <a href="#converter" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:p-2">Skip to converter</a>
          <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
              <a href="#top" className="flex items-center gap-2 font-extrabold">
                <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-sm text-white dark:text-slate-900">⇄</span>
                Mealy⇄Moore
              </a>
              <nav className="flex items-center gap-1 text-sm font-medium" aria-label="Main">
                <a className="hidden rounded-md px-3 py-1.5 hover:bg-brand/10 sm:block" href="#converter">Converter</a>
                <a className="rounded-md px-2 py-1.5 hover:bg-brand/10 sm:px-3" href="#learn">Learn</a>
                <button className="btn ml-1 sm:ml-2" onClick={() => setDark(!dark)} aria-pressed={dark} aria-label="Toggle dark mode">
                  {dark ? '☀ Light' : '☾ Dark'}
                </button>
              </nav>
            </div>
          </header>
          <div id="top" />
          <Hero />

          <main id="converter" className="mx-auto max-w-6xl scroll-mt-16 space-y-8 px-4 py-14">
            <section className="card" aria-labelledby="input-h">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 id="input-h" className="h2">1 · Enter a machine</h2>
                <LayoutGroup>
                  <div role="tablist" aria-label="Conversion direction" className="flex rounded-xl border border-line bg-surface2 p-1">
                    {(['mealy', 'moore'] as const).map((m) => (
                      <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMessage(null) }}
                        className={`relative rounded-lg px-4 py-1.5 text-sm font-bold ${mode === m ? 'text-white dark:text-slate-900' : 'text-mute hover:text-ink'}`}>
                        {mode === m && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-lg bg-brand" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                        <span className="relative">{m === 'mealy' ? 'Mealy → Moore' : 'Moore → Mealy'}</span>
                      </button>
                    ))}
                  </div>
                </LayoutGroup>
              </div>

              <div className="mb-5 flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">Preset</span>
                  <select className="field max-w-[18rem]" value={presetIdx[mode]} aria-label="Preset examples"
                    onChange={(e) => {
                      const i = +e.target.value
                      if (i < 0) return
                      const p = presets[i]
                      loadDraft(mode, mode === 'mealy' ? mealyToDraft(p.machine as MealyMachine) : mooreToDraft(p.machine as MooreMachine), i)
                    }}>
                    <option value={-1}>Custom machine</option>
                    {presets.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
                  </select>
                </label>
                <button className="btn" onClick={() => loadDraft(mode, mode === 'mealy' ? mealyToDraft(randomMealy()) : mooreToDraft(randomMoore()))}>🎲 Random</button>
                <button className="btn" onClick={() => fileRef.current?.click()}>Import JSON</button>
                <button className="btn" onClick={exportJson}>Export JSON</button>
                <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Import machine from JSON file" onChange={(e) => onImport(e.target.files?.[0])} />
              </div>
              {presetIdx[mode] >= 0 && <p className="-mt-2 mb-4 text-sm text-mute">{presets[presetIdx[mode]].description}</p>}
              {message && <p role="status" className={`mb-4 text-sm font-medium ${message.ok ? 'text-good' : 'text-bad'}`}>{message.ok ? '✓' : '⚠'} {message.text}</p>}

              {mode === 'mealy' && (
                <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line bg-surface2/60 px-4 py-3 text-sm">
                  <label className="flex items-center gap-2">
                    <span className="font-semibold">Default output</span>
                    <select className="field font-mono" value={effDefault} onChange={(e) => setDefaultOutput(e.target.value)} aria-describedby="def-help">
                      {draft.outputs.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </label>
                  <span id="def-help" className="text-mute">for the new start state / states with no incoming edge</span>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={removeUnreachable} onChange={(e) => setRemoveUnreachable(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--brand))]" />
                    Remove unreachable states
                  </label>
                </div>
              )}

              <TableEditor draft={draft} onChange={setDraft} issues={issues} />

              <div className="mt-4" role="status" aria-live="polite">
                {issues.length === 0 ? (
                  <p className="font-semibold text-good">✓ The machine is complete and deterministic. Results below are up to date.</p>
                ) : (
                  <div className="rounded-xl border-2 border-bad/60 bg-bad/10 p-3">
                    <p className="mb-1 font-bold text-bad">⚠ Fix {issues.length} problem{issues.length > 1 ? 's' : ''} to see the conversion</p>
                    <ul className="list-disc space-y-0.5 pl-5 text-sm">
                      {issues.slice(0, 8).map((i, k) => <li key={k}>{i.message}</li>)}
                      {issues.length > 8 && <li>…and {issues.length - 8} more.</li>}
                    </ul>
                  </div>
                )}
              </div>
            </section>

            {view && verifyProps && (
              <>
                <div className="sticky top-14 z-30 -mx-1 flex flex-wrap items-center gap-1 rounded-xl border border-line bg-bg/90 px-2 py-1.5 text-sm backdrop-blur" aria-label="Result sections">
                  {subnav.map(([id, label]) => <a key={id} href={`#${id}`} className="rounded-md px-3 py-1 font-medium hover:bg-brand/10">{label}</a>)}
                  <span className="ml-auto flex gap-2">
                    <button className="btn-sm" onClick={() => window.print()} title="Opens the print dialog; choose “Save as PDF”">🖨 Print / PDF</button>
                  </span>
                </div>

                <section id="walk" className="card scroll-mt-32" aria-labelledby="walk-h">
                  <h2 id="walk-h" className="h2 mb-1">2 · Step-by-step walkthrough</h2>
                  <p className="mb-5 text-mute">{view.mealyToMoore ? 'Mealy → Moore' : 'Moore → Mealy'}: each step highlights the matching states and transitions in the diagrams.</p>
                  <Stepper steps={view.conv.steps} index={stepIndex} setIndex={setStepIndex} />
                  <div className="mt-6 grid gap-5 lg:grid-cols-2">
                    <Diagram model={view.srcModel} title={view.mealyToMoore ? 'Mealy machine (given)' : 'Moore machine (given)'} highlightStates={union(hl.srcStates, undefined)} highlightKeys={hl.srcTransitions} />
                    <Diagram model={view.resModel} title={view.mealyToMoore ? 'Moore machine (result)' : 'Mealy machine (result)'} highlightStates={hl.resStates} highlightKeys={hl.resTransitions} />
                  </div>
                  <div className="mt-3"><Legend moore={!view.mealyToMoore} /></div>
                </section>

                <section id="formal" className="card scroll-mt-32" aria-labelledby="formal-h">
                  <h2 id="formal-h" className="h2 mb-5">3 · Formal expressions</h2>
                  <div className="grid gap-5 lg:grid-cols-2">
                    <FormalPanel title={view.mealyToMoore ? 'Mealy machine (given)' : 'Moore machine (given)'} parts={view.srcFormal} />
                    <FormalPanel title={view.mealyToMoore ? 'Moore machine (result)' : 'Mealy machine (result)'} parts={view.resFormal} />
                  </div>
                </section>

                <section id="tables" className="card scroll-mt-32" aria-labelledby="tables-h">
                  <h2 id="tables-h" className="h2 mb-5">4 · Tables</h2>
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="min-w-0 space-y-4">
                      <h3 className="font-bold">{view.mealyToMoore ? 'Mealy machine (given)' : 'Moore machine (given)'}</h3>
                      {view.srcTables.map((t, i) => <DataTable key={i} table={t} csvName={`source-table-${i + 1}`} />)}
                    </div>
                    <div className="min-w-0 space-y-4">
                      <h3 className="font-bold">{view.mealyToMoore ? 'Moore machine (result)' : 'Mealy machine (result)'}</h3>
                      {view.resTables.map((t, i) => <DataTable key={i} table={t} csvName={`result-table-${i + 1}`} />)}
                    </div>
                  </div>
                </section>

                <section id="mapping" className="card scroll-mt-32" aria-labelledby="map-h">
                  <h2 id="map-h" className="h2 mb-5">5 · Mapping: old → new</h2>
                  <MappingView mapping={view.conv.mapping} removed={view.conv.removed} onHover={setHover} />
                </section>

                <section id="verify" className="card scroll-mt-32" aria-labelledby="verify-h">
                  <h2 id="verify-h" className="h2 mb-5">6 · Verify equivalence</h2>
                  <Verification {...verifyProps} sourceIsMealy={sourceIsMealy} />
                </section>
              </>
            )}
          </main>

          <Learn />
          <footer className="border-t border-line py-8 text-center text-sm text-mute">CSC205 Theory of Automata · Mealy ⇄ Moore Converter · runs entirely in your browser</footer>
        </div>
        {view && <PrintReport view={view} />}
      </MotionConfig>
    </ThemeContext.Provider>
  )
}
