import { describe, expect, it } from 'vitest'
import {
  compareMealyMealy,
  compareMealyMoore,
  compareMooreMoore,
  mealyToMoore,
  mooreToMealy,
  parseInput,
  randomMealy,
  randomMoore,
  runMealy,
  runMoore,
  tableToCsv,
  mealyTables,
  validateMealy,
  validateMoore,
  mealyToDraft,
  draftToMealy,
  parseMachineJson,
} from '../src/core'
import type { MealyMachine, MooreMachine } from '../src/core'
import { mealyPresets, moorePresets } from '../src/data/presets'

const mealy = (
  states: string[],
  rows: string[][], // per state: ["to/out" for input 0, for input 1]
  start = states[0],
): MealyMachine => ({
  states,
  inputAlphabet: ['0', '1'],
  outputAlphabet: ['0', '1'],
  startState: start,
  transitions: states.flatMap((from, i) =>
    ['0', '1'].map((input, j) => {
      const [to, output] = rows[i][j].split('/')
      return { from, input, to, output }
    }),
  ),
})
const moore = (states: string[], outs: string[], rows: string[][], start = states[0]): MooreMachine => ({
  states,
  inputAlphabet: ['0', '1'],
  outputAlphabet: ['0', '1'],
  startState: start,
  stateOutput: Object.fromEntries(states.map((s, i) => [s, outs[i]])),
  transitions: states.flatMap((from, i) => ['0', '1'].map((input, j) => ({ from, input, to: rows[i][j] }))),
})

const extraMealy: Record<string, MealyMachine> = {
  singleState: mealy(['a'], [['a/1', 'a/0']]),
  selfLoopsOnly: mealy(['a', 'b'], [['a/0', 'a/1'], ['b/1', 'b/0']]),
  noIncomingAtAll: mealy(['s', 'x', 'y'], [['x/0', 'y/1'], ['x/1', 'x/1'], ['y/0', 'y/0']]),
  startWithIncomingSameOutput: mealy(['a', 'b'], [['a/1', 'b/1'], ['a/1', 'b/1']]),
  startWithMixedIncoming: mealy(['a', 'b'], [['a/0', 'b/1'], ['a/1', 'b/0']]),
  unreachableState: mealy(['a', 'b', 'c'], [['a/0', 'b/1'], ['a/1', 'b/0'], ['c/0', 'a/1']]),
  fiveStates: mealy(
    ['a', 'b', 'c', 'd', 'e'],
    [['b/0', 'c/1'], ['c/1', 'd/0'], ['d/0', 'e/1'], ['e/1', 'a/0'], ['a/0', 'b/1']],
  ),
}

describe('Mealy → Moore', () => {
  const machines: [string, MealyMachine][] = [
    ...mealyPresets.map((p) => [p.name, p.machine] as [string, MealyMachine]),
    ...Object.entries(extraMealy),
  ]
  it('has at least 10 machines under test', () => expect(machines.length).toBeGreaterThanOrEqual(10))

  for (const [name, m] of machines) {
    it(`is valid and equivalent: ${name}`, () => {
      expect(validateMealy(m)).toEqual([])
      for (const remove of [true, false]) {
        const c = mealyToMoore(m, { removeUnreachable: remove })
        expect(validateMoore(c.result)).toEqual([])
        expect(compareMealyMoore(m, c.result, 8).ok).toBe(true)
        expect(c.steps.length).toBeGreaterThan(4)
      }
    })
  }

  it('splits a state with several different incoming outputs', () => {
    const c = mealyToMoore(mealyPresets[2].machine)
    const names = c.result.states
    expect(names).toContain('q2_0')
    expect(names).toContain('q2_1')
    expect(c.result.stateOutput['q2_0']).toBe('0')
    expect(c.result.stateOutput['q2_1']).toBe('1')
    expect(names).toContain('q1') // single incoming output: not split
    expect(c.mapping.states.find((s) => s.old === 'q2')!.new).toEqual(['q2_0', 'q2_1'])
  })

  it('creates q0′ when the start state has mixed incoming outputs', () => {
    const c = mealyToMoore(extraMealy.startWithMixedIncoming, { defaultOutput: '1' })
    expect(c.result.startState).toBe("a'")
    expect(c.result.stateOutput["a'"]).toBe('1')
    expect(c.result.states).toContain('a_0')
  })

  it('does not create an extra state when the start state has one incoming output', () => {
    const c = mealyToMoore(extraMealy.startWithIncomingSameOutput)
    expect(c.result.startState).toBe('a')
    expect(c.result.stateOutput.a).toBe('1')
  })

  it('gives a start state with no incoming edges the default output', () => {
    const c = mealyToMoore(extraMealy.noIncomingAtAll, { defaultOutput: '1' })
    expect(c.result.startState).toBe('s')
    expect(c.result.stateOutput.s).toBe('1')
  })

  it('removes unreachable states only when asked', () => {
    const on = mealyToMoore(extraMealy.unreachableState, { removeUnreachable: true })
    const off = mealyToMoore(extraMealy.unreachableState, { removeUnreachable: false })
    expect(on.removed).toEqual(['c'])
    expect(on.result.states).not.toContain('c')
    expect(off.result.states).toContain('c')
  })

  it('handles single-state machines', () => {
    const c = mealyToMoore(extraMealy.singleState)
    expect(c.result.states.length).toBe(3) // a_1, a_0 plus the new start a′
    expect(compareMealyMoore(extraMealy.singleState, c.result, 8).ok).toBe(true)
  })

  it('records a result transition for every source transition', () => {
    const c = mealyToMoore(mealyPresets[2].machine)
    const dst = new Set(c.mapping.transitions.map((t) => t.dst))
    for (const t of c.result.transitions) expect(dst.has(`${t.from}|${t.input}`)).toBe(true)
  })
})

describe('Moore → Mealy', () => {
  const extraMoore: [string, MooreMachine][] = [
    ['selfLoops', moore(['a', 'b'], ['0', '1'], [['a', 'a'], ['b', 'b']])],
    ['single', moore(['s'], ['1'], [['s', 's']])],
    ['allSameOutput', moore(['a', 'b', 'c'], ['1', '1', '1'], [['b', 'c'], ['c', 'a'], ['a', 'b']])],
    ['unreachable', moore(['a', 'b'], ['0', '1'], [['a', 'a'], ['b', 'a']])],
    ['startReentered', moore(['a', 'b'], ['0', '1'], [['b', 'a'], ['a', 'b']])],
    ['cycle4', moore(['a', 'b', 'c', 'd'], ['0', '1', '0', '1'], [['b', 'c'], ['c', 'd'], ['d', 'a'], ['a', 'b']])],
  ]
  const machines: [string, MooreMachine][] = [...moorePresets.map((p) => [p.name, p.machine] as [string, MooreMachine]), ...extraMoore]
  it('has at least 10 machines under test', () => expect(machines.length).toBeGreaterThanOrEqual(10))

  for (const [name, m] of machines) {
    it(`is valid and equivalent: ${name}`, () => {
      expect(validateMoore(m)).toEqual([])
      const c = mooreToMealy(m)
      expect(validateMealy(c.result)).toEqual([])
      expect(c.result.states).toEqual(m.states)
      expect(c.result.startState).toBe(m.startState)
      expect(compareMealyMoore(c.result, m, 8).ok).toBe(true)
    })
  }

  it('uses the Moore output of the target as Mealy output', () => {
    const c = mooreToMealy(moorePresets[0].machine)
    const t = c.result.transitions.find((x) => x.from === 's2' && x.input === '1')!
    expect(t).toMatchObject({ to: 's3', output: '1' })
  })

  it('Mealy output is the Moore output without its first symbol', () => {
    const m = moorePresets[1].machine
    const c = mooreToMealy(m)
    const w = ['1', '1', '0', '1']
    expect(runMealy(c.result, w).outputs).toEqual(runMoore(m, w).outputs.slice(1))
    expect(runMoore(m, w).outputs.length).toBe(w.length + 1)
  })
})

describe('round trips on random machines', () => {
  it('Mealy → Moore → Mealy keeps the behaviour (length ≤ 8)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const m = randomMealy(seed)
      expect(validateMealy(m)).toEqual([])
      const moore1 = mealyToMoore(m, { removeUnreachable: seed % 2 === 0 }).result
      const back = mooreToMealy(moore1).result
      expect(compareMealyMealy(m, back, 8).ok).toBe(true)
    }
  })
  it('Moore → Mealy → Moore keeps the behaviour (length ≤ 8)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const m = randomMoore(seed)
      expect(validateMoore(m)).toEqual([])
      const mealy1 = mooreToMealy(m).result
      const back = mealyToMoore(mealy1, { defaultOutput: '0' }).result
      expect(compareMooreMoore(m, back, 8).ok).toBe(true)
    }
  })
  it('detects a mismatch', () => {
    const m = mealyPresets[1].machine
    const c = mealyToMoore(m).result
    const broken = { ...c, stateOutput: { ...c.stateOutput } }
    broken.stateOutput[broken.states[broken.states.length - 1]] = '1'
    const r = compareMealyMoore(m, broken, 6)
    // Either the change is observable or the state was already 1; make sure a definite flip is caught.
    const flipped = { ...c, stateOutput: Object.fromEntries(Object.entries(c.stateOutput).map(([k, v]) => [k, v === '0' ? '1' : '0'])) }
    expect(compareMealyMoore(m, flipped, 6).ok).toBe(false)
    expect(typeof r.ok).toBe('boolean')
  })
})

describe('validator', () => {
  const base = () => mealy(['a', 'b'], [['a/0', 'b/1'], ['a/1', 'b/0']])
  it('accepts a good machine', () => expect(validateMealy(base())).toEqual([]))
  it('flags a missing transition', () => {
    const m = base()
    m.transitions.pop()
    const i = validateMealy(m)
    expect(i[0].message).toMatch(/incomplete/)
    expect(i[0].cell).toEqual({ state: 'b', input: '1' })
  })
  it('flags nondeterminism', () => {
    const m = base()
    m.transitions.push({ from: 'a', input: '0', to: 'b', output: '1' })
    expect(validateMealy(m).some((x) => /deterministic/.test(x.message))).toBe(true)
  })
  it('flags a missing start state', () => {
    const m = base()
    m.startState = 'zzz'
    expect(validateMealy(m).some((x) => x.field === 'startState')).toBe(true)
  })
  it('flags symbols outside the alphabets', () => {
    const m = base()
    m.transitions[0].output = '9'
    m.transitions[1].input = 'x'
    m.transitions[2].to = 'nope'
    const msgs = validateMealy(m).map((x) => x.message).join('\n')
    expect(msgs).toMatch(/output alphabet/)
    expect(msgs).toMatch(/input alphabet/)
    expect(msgs).toMatch(/unknown state/)
  })
  it('flags duplicate or empty names and empty alphabets', () => {
    const m = base()
    m.states = ['a', 'a']
    m.inputAlphabet = []
    expect(validateMealy(m).length).toBeGreaterThanOrEqual(2)
    expect(validateMealy({ ...base(), states: [''] }).length).toBeGreaterThan(0)
  })
  it('flags missing Moore outputs', () => {
    const m = moore(['a', 'b'], ['0', '1'], [['a', 'b'], ['b', 'a']])
    delete m.stateOutput.b
    m.stateOutput.a = 'zz'
    const i = validateMoore(m)
    expect(i.filter((x) => x.state).map((x) => x.state).sort()).toEqual(['a', 'b'])
  })
})

describe('helpers', () => {
  it('parses input strings', () => {
    expect(parseInput('0 1,1', ['0', '1'])).toEqual({ symbols: ['0', '1', '1'] })
    expect(parseInput('012', ['0', '1']).invalid).toBe('2')
    expect(parseInput('a b', ['a', 'b']).symbols).toEqual(['a', 'b'])
    expect(parseInput('', ['0']).symbols).toEqual([])
  })
  it('exports tables to CSV', () => {
    const csv = tableToCsv(mealyTables(mealyPresets[0].machine)[0])
    expect(csv.split('\n')[0]).toBe('State,0,1')
  })
  it('round-trips drafts and JSON', () => {
    const m = mealyPresets[1].machine
    expect(draftToMealy(mealyToDraft(m))).toEqual(m)
    const parsed = parseMachineJson(JSON.stringify(m))
    expect(parsed.kind).toBe('mealy')
    const mo = parseMachineJson(JSON.stringify(moorePresets[0].machine))
    expect(mo.kind).toBe('moore')
    expect(() => parseMachineJson('{')).toThrow()
    expect(() => parseMachineJson('{}')).toThrow()
  })
})
