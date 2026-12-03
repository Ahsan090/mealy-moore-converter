import type { MealyMachine, MooreMachine } from '../core/types'

/** rows[state] = one "next/out" string per input symbol, in alphabet order. */
function mealy(
  inputs: string[],
  outputs: string[],
  start: string,
  rows: Record<string, string[]>,
): MealyMachine {
  const states = Object.keys(rows)
  return {
    states,
    inputAlphabet: inputs,
    outputAlphabet: outputs,
    startState: start,
    transitions: states.flatMap((from) =>
      inputs.map((input, i) => {
        const [to, output] = rows[from][i].split('/')
        return { from, input, to, output }
      }),
    ),
  }
}

/** rows[state] = [output, ...next state per input]. */
function moore(inputs: string[], outputs: string[], start: string, rows: Record<string, string[]>): MooreMachine {
  const states = Object.keys(rows)
  return {
    states,
    inputAlphabet: inputs,
    outputAlphabet: outputs,
    startState: start,
    stateOutput: Object.fromEntries(states.map((s) => [s, rows[s][0]])),
    transitions: states.flatMap((from) => inputs.map((input, i) => ({ from, input, to: rows[from][i + 1] }))),
  }
}

export interface Preset<M> { name: string; description: string; machine: M }

export const mealyPresets: Preset<MealyMachine>[] = [
  {
    name: "1's complement (single state)",
    description: 'Flips every bit. One state, so every state has one incoming output set per symbol.',
    machine: mealy(['0', '1'], ['0', '1'], 'q0', { q0: ['q0/1', 'q0/0'] }),
  },
  {
    name: 'Sequence detector "101" (overlapping)',
    description: 'Outputs 1 each time the input just ended with 101.',
    machine: mealy(['0', '1'], ['0', '1'], 'q0', {
      q0: ['q0/0', 'q1/0'],
      q1: ['q2/0', 'q1/0'],
      q2: ['q0/0', 'q1/1'],
    }),
  },
  {
    name: 'Textbook: states with mixed incoming outputs',
    description: 'q2 and q4 are entered with both outputs, so they are split in two.',
    machine: mealy(['0', '1'], ['0', '1'], 'q1', {
      q1: ['q3/0', 'q2/0'],
      q2: ['q1/1', 'q4/0'],
      q3: ['q2/1', 'q1/1'],
      q4: ['q4/1', 'q3/0'],
    }),
  },
  {
    name: 'Running parity',
    description: 'Outputs the parity of the number of 1s read so far.',
    machine: mealy(['0', '1'], ['0', '1'], 'even', { even: ['even/0', 'odd/1'], odd: ['odd/1', 'even/0'] }),
  },
  {
    name: 'Start state without incoming edges',
    description: 'q0 is never re-entered, so it gets the default output.',
    machine: mealy(['0', '1'], ['0', '1'], 'q0', {
      q0: ['q1/1', 'q2/0'],
      q1: ['q1/0', 'q2/1'],
      q2: ['q1/1', 'q2/0'],
    }),
  },
  {
    name: 'Start state entered with two outputs',
    description: 'q0 is re-entered with 1 and with 0, so a new start state q0′ is created.',
    machine: mealy(['0', '1'], ['0', '1'], 'q0', { q0: ['q0/1', 'q1/0'], q1: ['q0/0', 'q1/1'] }),
  },
]

export const moorePresets: Preset<MooreMachine>[] = [
  {
    name: 'Sequence detector "101" (overlapping)',
    description: 'Output 1 in the state reached right after 101.',
    machine: moore(['0', '1'], ['0', '1'], 's0', {
      s0: ['0', 's0', 's1'],
      s1: ['0', 's2', 's1'],
      s2: ['0', 's0', 's3'],
      s3: ['1', 's2', 's1'],
    }),
  },
  {
    name: 'Ones counter modulo 3',
    description: 'Outputs how many 1s were read, modulo 3 (three output symbols).',
    machine: moore(['0', '1'], ['0', '1', '2'], 'r0', {
      r0: ['0', 'r0', 'r1'],
      r1: ['1', 'r1', 'r2'],
      r2: ['2', 'r2', 'r0'],
    }),
  },
  {
    name: 'Parity (two states)',
    description: 'Output is the parity of the 1s read so far.',
    machine: moore(['0', '1'], ['0', '1'], 'e', { e: ['0', 'e', 'o'], o: ['1', 'o', 'e'] }),
  },
  {
    name: 'Four-state textbook machine',
    description: 'A small machine with a self-loop on every state.',
    machine: moore(['0', '1'], ['0', '1'], 'A', {
      A: ['0', 'A', 'B'],
      B: ['1', 'C', 'B'],
      C: ['0', 'D', 'A'],
      D: ['1', 'D', 'C'],
    }),
  },
  {
    name: 'Single state',
    description: 'The smallest possible machine.',
    machine: moore(['a', 'b'], ['x', 'y'], 's', { s: ['y', 's', 's'] }),
  },
]
