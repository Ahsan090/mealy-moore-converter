import { useId, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import type { GraphModel, Pt } from '../utils/graph'
import { layout } from '../utils/graph'
import { palettes, useDark } from './theme'
import { downloadPng, downloadSvg } from '../utils/export'

interface Props {
  model: GraphModel
  title: string
  highlightStates?: string[]
  highlightKeys?: string[]
  activeStates?: string[]
  activeKeys?: string[]
  forceLight?: boolean
  compact?: boolean
  hideTools?: boolean
}

const FONT = "ui-monospace, 'JetBrains Mono', Consolas, monospace"

function edgeGeometry(a: Pt, b: Pt, ra: number, rb: number, bend: number) {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy) || 1
  const nx = -dy / d
  const ny = dx / d
  const c = { x: mx + nx * bend * 2, y: my + ny * bend * 2 }
  const dir = (from: Pt, to: Pt) => {
    const l = Math.hypot(to.x - from.x, to.y - from.y) || 1
    return { x: (to.x - from.x) / l, y: (to.y - from.y) / l }
  }
  const d1 = dir(a, c)
  const d2 = dir(b, c)
  const p1 = { x: a.x + d1.x * ra, y: a.y + d1.y * ra }
  const p2 = { x: b.x + d2.x * (rb + 4), y: b.y + d2.y * (rb + 4) }
  return { p1, p2, c }
}

export function Diagram({ model, title, highlightStates = [], highlightKeys = [], activeStates = [], activeKeys = [], forceLight, compact, hideTools }: Props) {
  const dark = useDark() && !forceLight
  const P = dark ? palettes.dark : palettes.light
  const uid = useId().replace(/:/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const { pos, angle, box } = useMemo(() => layout(model), [model])
  const r = model.kind === 'moore' ? 32 : 26
  const hiS = new Set(highlightStates)
  const hiK = new Set(highlightKeys)
  const acS = new Set(activeStates)
  const acK = new Set(activeKeys)
  const pairs = new Set(model.edges.map((e) => `${e.from}\u0000${e.to}`))
  const order = model.nodes.map((n) => n.id)

  const marker = (id: string, color: string) => (
    <marker id={`${uid}-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill={color} />
    </marker>
  )

  const labelBox = (x: number, y: number, lines: string[], color: string, bold: boolean, stroke?: string) => {
    const w = Math.max(...lines.map((l) => l.length)) * 7.4 + 12
    const h = lines.length * 15 + 6
    return (
      <g>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={7} fill={P.pill} fillOpacity={0.94} stroke={stroke ?? 'none'} strokeWidth={stroke ? 1.5 : 0} />
        {lines.map((l, i) => (
          <text key={i} x={x} y={y - h / 2 + 15 + i * 15 - 1} textAnchor="middle" fontSize={13} fontFamily={FONT} fontWeight={bold ? 700 : 500} fill={color}>
            {l}
          </text>
        ))}
      </g>
    )
  }

  const edgeEls = model.edges.map((e, ei) => {
    const isHi = e.labels.some((l) => hiK.has(l.key))
    const isAc = e.labels.some((l) => acK.has(l.key))
    const color = isAc ? P.activeStroke : isHi ? P.hiStroke : P.edge
    const mk = isAc ? 'ma' : isHi ? 'mh' : 'm'
    const sw = isAc || isHi ? 3.2 : 1.8
    const lines = e.labels.length <= 3 ? [e.labels.map((l) => l.text).join(', ')] : e.labels.map((l) => l.text)
    const dashed = isHi && !isAc ? '7 4' : undefined
    const a = pos[e.from]
    const b = pos[e.to]
    if (!a || !b) return null
    const common = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.35, delay: 0.03 * ei } }
    if (e.from === e.to) {
      let ang = angle[e.from] ?? -Math.PI / 2
      const node = model.nodes.find((n) => n.id === e.from)
      if (node?.start && Math.cos(ang) < -0.5) ang = -Math.PI / 2
      const o = { x: Math.cos(ang), y: Math.sin(ang) }
      const t = { x: -o.y, y: o.x }
      const s = (k: number, d: number) => ({ x: a.x + o.x * d + t.x * k, y: a.y + o.y * d + t.y * k })
      const p1 = s(-r * 0.55, r * 0.85)
      const p2 = s(r * 0.55, r * 0.85)
      const c1 = s(-r * 1.15, r * 2.9)
      const c2 = s(r * 1.15, r * 2.9)
      const lab = s(0, r * 2.35 + 12)
      return (
        <motion.g key={`e${ei}`} {...common}>
          <path d={`M${p1.x},${p1.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={dashed} markerEnd={`url(#${uid}-${mk})`} />
          {labelBox(lab.x, lab.y, lines, P.text, isHi || isAc, isHi || isAc ? color : undefined)}
        </motion.g>
      )
    }
    const hasReverse = pairs.has(`${e.to}\u0000${e.from}`)
    const bend = hasReverse ? 24 : 9
    const { p1, p2, c } = edgeGeometry(a, b, r, r, bend)
    const tt = hasReverse ? 0.5 : 0.36 + 0.28 * ((order.indexOf(e.from) + order.indexOf(e.to)) % 2)
    const lx = (1 - tt) * (1 - tt) * p1.x + 2 * (1 - tt) * tt * c.x + tt * tt * p2.x
    const ly = (1 - tt) * (1 - tt) * p1.y + 2 * (1 - tt) * tt * c.y + tt * tt * p2.y
    return (
      <motion.g key={`e${ei}`} {...common}>
        <path d={`M${p1.x},${p1.y} Q${c.x},${c.y} ${p2.x},${p2.y}`} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={dashed} markerEnd={`url(#${uid}-${mk})`} />
        {labelBox(lx, ly, lines, P.text, isHi || isAc, isHi || isAc ? color : undefined)}
      </motion.g>
    )
  })

  const nodeEls = model.nodes.map((n, i) => {
    const p = pos[n.id]
    const isAc = acS.has(n.id)
    const isHi = hiS.has(n.id)
    let fill = P.node
    let stroke = P.nodeStroke
    if (n.start) { fill = P.startFill; stroke = P.startStroke }
    if (n.fresh) { fill = P.newFill; stroke = P.newStroke }
    if (isHi) { fill = P.hiFill; stroke = P.hiStroke }
    if (isAc) { fill = P.activeFill; stroke = P.activeStroke }
    const fs = n.id.length > 5 ? 10.5 : n.id.length > 3 ? 12.5 : 14
    const label = `${n.id}${n.sub !== undefined ? `, output ${n.sub}` : ''}${n.start ? ', start state' : ''}${n.fresh ? ', new state' : ''}`
    return (
      <motion.g
        key={n.id}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, delay: 0.04 * i }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        role="img"
        aria-label={label}
      >
        {(isHi || isAc) && <circle cx={p.x} cy={p.y} r={r + 7} fill="none" stroke={stroke} strokeWidth={2} strokeOpacity={0.45} />}
        <circle cx={p.x} cy={p.y} r={r} fill={fill} stroke={stroke} strokeWidth={isHi || isAc ? 4 : n.start ? 3 : 2} strokeDasharray={n.fresh ? '6 3' : undefined} />
        {n.sub !== undefined ? (
          <>
            <line x1={p.x - r * 0.8} x2={p.x + r * 0.8} y1={p.y} y2={p.y} stroke={stroke} strokeWidth={1.2} />
            <text x={p.x} y={p.y - 6} textAnchor="middle" fontSize={fs} fontFamily={FONT} fontWeight={700} fill={P.text}>{n.id}</text>
            <text x={p.x} y={p.y + 16} textAnchor="middle" fontSize={14} fontFamily={FONT} fill={P.text}>{n.sub}</text>
          </>
        ) : (
          <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={fs} fontFamily={FONT} fontWeight={700} fill={P.text}>{n.id}</text>
        )}
        {n.start && (
          <g>
            <line x1={p.x - r - 46} y1={p.y} x2={p.x - r - 3} y2={p.y} stroke={P.startStroke} strokeWidth={3} markerEnd={`url(#${uid}-ms)`} />
            <text x={p.x - r - 48} y={p.y - 8} textAnchor="end" fontSize={11} fontFamily={FONT} fontWeight={700} fill={P.startStroke}>start</text>
          </g>
        )}
      </motion.g>
    )
  })

  return (
    <figure className="m-0">
      {!hideTools && (
        <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">{title}</span>
          <span className="flex gap-1.5">
            <button className="btn-sm" onClick={() => svgRef.current && downloadSvg(svgRef.current, `${title.replace(/\W+/g, '-').toLowerCase()}.svg`)}>SVG</button>
            <button className="btn-sm" onClick={() => svgRef.current && downloadPng(svgRef.current, `${title.replace(/\W+/g, '-').toLowerCase()}.png`)}>PNG</button>
          </span>
        </figcaption>
      )}
      <svg
        ref={svgRef}
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        className="w-full rounded-xl border border-line"
        style={{ background: P.bg, maxHeight: compact ? 300 : 460, height: 'auto' }}
        role="group"
        aria-label={`${title}: state diagram with ${model.nodes.length} states`}
      >
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={P.bg} />
        <defs>
          {marker('m', P.edge)}
          {marker('mh', P.hiStroke)}
          {marker('ma', P.activeStroke)}
          {marker('ms', P.startStroke)}
        </defs>
        {edgeEls}
        {nodeEls}
      </svg>
    </figure>
  )
}

export function Legend({ moore }: { moore: boolean }) {
  const item = (cls: string, label: string) => (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-block h-3.5 w-3.5 rounded-full border-2 ${cls}`} />
      {label}
    </span>
  )
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute" aria-label="Diagram legend">
      {item('border-[#0072B2] bg-[#dbeafe] dark:bg-[#0c2d4a] dark:border-[#56B4E9]', 'start (arrow)')}
      {item('border-dashed border-[#B87500] bg-[#fff1cc] dark:bg-[#3b2d08] dark:border-[#F0B429]', 'new / split (dashed)')}
      {item('border-[4px] border-[#D55E00] bg-[#ffe3d1] dark:bg-[#4a2410] dark:border-[#F28E5C]', 'highlighted (thick)')}
      <span>{moore ? 'state: name over output' : 'edge: input/output'}</span>
    </div>
  )
}
