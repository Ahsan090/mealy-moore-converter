import type { FormalPart } from '../core/formal'
import { Tex } from './Katex'

export function FormalPanel({ title, parts }: { title: string; parts: FormalPart[] }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface p-4">
      <h3 className="mb-3 font-bold">{title}</h3>
      <dl className="space-y-3">
        {parts.map((p, i) => (
          <div key={i}>
            <dt className="text-xs font-semibold uppercase tracking-wide text-mute">{p.label}</dt>
            <dd className="m-0 max-h-56 overflow-auto"><Tex tex={p.tex} block /></dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
