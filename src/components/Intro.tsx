import { motion } from 'framer-motion'

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-60" style={{ background: 'radial-gradient(60rem 30rem at 15% -10%, rgb(var(--brand) / 0.22), transparent), radial-gradient(40rem 24rem at 90% 10%, rgb(var(--accent) / 0.2), transparent)' }} />
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-3 inline-block rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand">
            CSC205 · Theory of Automata
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="text-4xl font-black leading-tight tracking-tight sm:text-6xl">
            Mealy <span className="text-brand">⇄</span> Moore
            <br />Machine Converter
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-5 max-w-xl text-lg text-mute">
            Enter a machine, get the equivalent one — with every table, every formal definition and every step of the algorithm explained and animated.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-8 flex flex-wrap gap-3">
            <a href="#converter" className="btn btn-primary px-5 py-2.5 text-base">Start converting →</a>
            <a href="#learn" className="btn px-5 py-2.5 text-base">How it works</a>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} aria-hidden className="hidden lg:block">
          <svg viewBox="0 0 420 220" className="w-full rounded-2xl border border-line bg-surface p-4 shadow-soft">
            <defs><marker id="hm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="rgb(100,116,139)" /></marker></defs>
            <g stroke="rgb(100,116,139)" strokeWidth="2" fill="none" markerEnd="url(#hm)">
              <path d="M62,110 H98" stroke="#0072B2" strokeWidth="3" />
              <path d="M150,92 Q 210,50 262,92" /><path d="M262,128 Q 210,172 150,128" />
              <path d="M300,70 C 290,10 350,10 330,66" />
            </g>
            <g fontFamily="ui-monospace,monospace" fontSize="14" fontWeight="700" textAnchor="middle" fill="currentColor">
              <circle cx="125" cy="110" r="30" fill="#dbeafe" stroke="#0072B2" strokeWidth="3" /><text x="125" y="115">q0</text>
              <circle cx="295" cy="110" r="34" fill="rgb(255 241 204)" stroke="#B87500" strokeWidth="2" strokeDasharray="6 3" />
              <line x1="268" x2="322" y1="110" y2="110" stroke="#B87500" /><text x="295" y="104" fill="#0f172a">q1</text><text x="295" y="128" fill="#0f172a">1</text>
              <text x="206" y="58" fill="#334155">0/1</text><text x="206" y="178" fill="#334155">1/0</text><text x="340" y="22" fill="#334155">0/1</text>
            </g>
          </svg>
        </motion.div>
      </div>
    </section>
  )
}

export function Learn() {
  const card = 'rounded-2xl border border-line bg-surface p-5 shadow-soft'
  return (
    <section id="learn" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14" aria-labelledby="learn-h">
      <h2 id="learn-h" className="h2">How it works</h2>
      <p className="mt-2 max-w-3xl text-mute">Two ways to attach outputs to a finite-state machine, and a mechanical recipe to translate between them.</p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className={card}>
          <h3 className="text-lg font-bold">Mealy machine</h3>
          <p className="mt-2">The output is produced by the <b>transition</b>: λ : Q × Σ → Δ. Edges are labelled <code className="font-mono">input/output</code>. For an input of length n it prints exactly n symbols.</p>
        </div>
        <div className={card}>
          <h3 className="text-lg font-bold">Moore machine</h3>
          <p className="mt-2">The output belongs to the <b>state</b>: λ : Q → Δ. Nodes are drawn as <code className="font-mono">name over output</code>. It prints a symbol as soon as it enters a state — even before reading anything — so an input of length n yields n + 1 symbols.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <details className={card} open>
          <summary className="cursor-pointer text-lg font-bold">Mealy → Moore, in five moves</summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li><b>Collect</b> the distinct outputs on the edges entering each state.</li>
            <li><b>Split</b> a state with k different incoming outputs into k copies q<sub>b</sub>, each printing b.</li>
            <li><b>Start state:</b> if it is entered with several outputs, add a fresh copy q0′ with a default output.</li>
            <li><b>Rebuild</b> edges: if δ(q,a)=p with output c, then q<sub>b</sub> —a→ p<sub>c</sub>.</li>
            <li><b>Prune</b> states that can no longer be reached.</li>
          </ol>
        </details>
        <details className={card} open>
          <summary className="cursor-pointer text-lg font-bold">Moore → Mealy, in two moves</summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li>For each transition δ(q,a)=p, label it with the Moore output of the <b>target</b>: λ′(q,a)=λ(p).</li>
            <li>Keep the same states and start state, and drop the output column.</li>
          </ol>
        </details>
      </div>
      <div className="mt-5 rounded-2xl border-2 border-brand/40 bg-brand/5 p-5">
        <h3 className="font-bold">The “one symbol longer” rule</h3>
        <p className="mt-1">Moore output on w = λ(q0) followed by Mealy output on w. So the two machines are equivalent when the Moore output <em>without its first symbol</em> equals the Mealy output. The verification panel below uses exactly this comparison.</p>
      </div>
    </section>
  )
}
