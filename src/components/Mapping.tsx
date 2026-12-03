import type { Highlight, Mapping } from '../core/types'

interface Props { mapping: Mapping; onHover: (h: Highlight | null) => void; removed: string[] }

export function MappingView({ mapping, onHover, removed }: Props) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h3 className="mb-2 font-semibold">States: old → new</h3>
        <ul className="space-y-1.5">
          {mapping.states.map((s) => (
            <li key={s.old}>
              <button
                className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left font-mono text-sm transition hover:border-brand hover:bg-brand/5 focus-visible:border-brand"
                onMouseEnter={() => onHover({ srcStates: [s.old], resStates: s.new })}
                onFocus={() => onHover({ srcStates: [s.old], resStates: s.new })}
                onMouseLeave={() => onHover(null)}
                onBlur={() => onHover(null)}
              >
                <b>{s.old}</b> <span aria-label="maps to">⟶</span>
                {s.new.length ? s.new.map((n) => <span key={n} className="rounded-md bg-brand/15 px-2 py-0.5">{n}</span>) : <i className="text-mute">(removed)</i>}
              </button>
            </li>
          ))}
        </ul>
        {removed.length > 0 && <p className="mt-2 text-sm text-mute">Removed as unreachable: <span className="font-mono">{removed.join(', ')}</span></p>}
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Transitions: old → new</h3>
        <div className="max-h-96 overflow-auto rounded-lg border border-line">
          <table className="w-full border-collapse font-mono text-sm">
            <thead className="sticky top-0 bg-surface2">
              <tr><th className="px-3 py-1.5 text-left">Original</th><th className="border-l border-line px-3 py-1.5 text-left">Converted</th></tr>
            </thead>
            <tbody>
              {mapping.transitions.map((t, i) => (
                <tr
                  key={i}
                  tabIndex={0}
                  className="cursor-default border-t border-line hover:bg-hi/20 focus-visible:bg-hi/20"
                  onMouseEnter={() => onHover({ srcTransitions: [t.src], resTransitions: [t.dst] })}
                  onFocus={() => onHover({ srcTransitions: [t.src], resTransitions: [t.dst] })}
                  onMouseLeave={() => onHover(null)}
                  onBlur={() => onHover(null)}
                >
                  <td className="px-3 py-1">{t.srcLabel}</td>
                  <td className="border-l border-line px-3 py-1">{t.dstLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-mute">Hover or focus a row to highlight both transitions in the diagrams above.</p>
      </div>
    </div>
  )
}
