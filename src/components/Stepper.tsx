import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Step } from '../core/types'
import { DataTable } from './DataTable'

interface Props { steps: Step[]; index: number; setIndex: (i: number) => void }

export function Stepper({ steps, index, setIndex }: Props) {
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = steps.length - 1
  const step = steps[Math.min(index, last)]

  useEffect(() => {
    if (!playing) return
    if (index >= last) {
      setPlaying(false)
      return
    }
    const id = setTimeout(() => setIndex(index + 1), 3200 / speed)
    return () => clearTimeout(id)
  }, [playing, index, last, speed, setIndex])

  const go = (i: number) => {
    setPlaying(false)
    setIndex(Math.max(0, Math.min(last, i)))
  }
  const togglePlay = () => {
    if (!playing && index >= last) setIndex(0)
    setPlaying((p) => !p)
  }

  return (
    <div
      className="space-y-4"
      role="region"
      aria-label="Step-by-step walkthrough"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1)
        else if (e.key === 'ArrowLeft') go(index - 1)
        else if (e.key === ' ' && e.target === e.currentTarget) {
          e.preventDefault()
          togglePlay()
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => go(0)} disabled={index === 0} aria-label="First step">⏮</button>
        <button className="btn" onClick={() => go(index - 1)} disabled={index === 0}>← Prev</button>
        <button className="btn btn-primary min-w-[5.5rem]" onClick={togglePlay} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button className="btn" onClick={() => go(index + 1)} disabled={index === last}>Next →</button>
        <label className="ml-auto flex items-center gap-2 text-sm text-mute">
          Speed
          <input type="range" min={0.5} max={3} step={0.5} value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Playback speed" className="w-28 accent-[rgb(var(--brand))]" />
          <span className="w-8 font-mono">{speed}×</span>
        </label>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-surface2"
        role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index + 1}
        aria-label={`Step ${index + 1} of ${steps.length}`}
      >
        <motion.div className="h-full rounded-full bg-brand" animate={{ width: `${((index + 1) / steps.length) * 100}%` }} transition={{ duration: 0.35 }} />
      </div>
      <div className="text-xs text-mute">Step {index + 1} of {steps.length} — use ← → keys when this panel is focused</div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="space-y-3 rounded-xl border border-line bg-surface2/50 p-4"
          aria-live="polite"
        >
          <h3 className="text-lg font-bold">{step.title}</h3>
          <p className="leading-relaxed">{step.explanation}</p>
          {step.tables.map((t, i) => <DataTable key={i} table={t} dense />)}
        </motion.div>
      </AnimatePresence>

      <div className="flex flex-wrap gap-1.5" aria-label="Jump to step">
        {steps.map((s, i) => (
          <button
            key={s.id}
            onClick={() => go(i)}
            title={s.title}
            aria-label={`Go to ${s.title}`}
            aria-current={i === index}
            className={`h-6 min-w-6 rounded-md px-1.5 text-xs font-mono ${i === index ? 'bg-brand text-white' : 'bg-surface2 text-mute hover:bg-brand/20'}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
