import type { Table } from '../core/types'
import { tableToCsv } from '../core/tables'
import { download } from '../utils/export'

export function DataTable({ table, csvName, dense }: { table: Table; csvName?: string; dense?: boolean }) {
  const hi = new Set(table.highlightRows ?? [])
  return (
    <div className="min-w-0">
      {(table.caption || csvName) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-mute">{table.caption}</span>
          {csvName && (
            <button className="btn-sm" onClick={() => download(`${csvName}.csv`, tableToCsv(table), 'text/csv')} aria-label={`Download ${table.caption ?? 'table'} as CSV`}>
              CSV
            </button>
          )}
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse font-mono text-sm">
          <thead>
            <tr className="bg-surface2">
              {table.headers.map((h, i) => (
                <th key={i} scope="col" className={`border-b-2 border-line px-3 ${dense ? 'py-1' : 'py-1.5'} text-left font-semibold ${i > 0 ? 'border-l border-line' : ''}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, ri) => (
              <tr key={ri} className={hi.has(ri) ? 'bg-hi/20' : ri % 2 ? 'bg-surface2/50' : ''}>
                {r.map((c, ci) => (
                  <td key={ci} className={`border-t border-line px-3 ${dense ? 'py-1' : 'py-1.5'} ${ci === 0 ? 'font-semibold' : 'border-l border-line'} whitespace-pre-wrap`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
