'use client'

import React, { useId, useRef } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { sound } from '../../utils/audio'

const SOFT = [0.22, 1, 0.36, 1]
const BRAND = '0px 0px -30% 0px'

const HEAD_ROWS = [
  ['How', 'it', 'built', 'up.'],
  ['Engineering', 'timeline.'],
]

const ROADMAP_STYLES = `
.career-roadmap {
  --cr-base: #0c1527;
  --cr-card: rgba(15, 26, 48, 0.92);
  --cr-ink: #f4ede0;
  --cr-muted: #c4b7a1;
  --cr-points: rgba(244, 237, 224, 0.22);
  --cr-gradient: linear-gradient(180deg, #ff6b5b 0%, #ff8577 55%, #f4ede0 100%);
  position: relative;
  overflow: clip;
  padding-bottom: max(72px, 14vh);
  background: var(--cr-base);
  color: var(--cr-ink);
}
.career-roadmap *, .career-roadmap *::before, .career-roadmap *::after { box-sizing: border-box; }

.career-roadmap .cr-head {
  position: relative;
  z-index: 3;
  padding: clamp(36px, 5vh, 56px) 24px 8px;
  background: var(--cr-base);
  text-align: center;
}
.career-roadmap .cr-row { display: block; }
.career-roadmap .cr-mask {
  display: inline-block;
  overflow: clip;
  padding-bottom: 0.08em;
  margin-bottom: -0.08em;
  vertical-align: top;
}
.career-roadmap .cr-word { display: inline-block; }

.career-roadmap .cr-travel {
  position: relative;
  z-index: 1;
  max-width: 1040px;
  margin: clamp(32px, 6vh, 64px) auto 0;
  padding: 0 24px;
}
.career-roadmap .cr-line {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 24px;
  width: 2px;
  translate: -50% 0;
  background: radial-gradient(circle, var(--cr-points) 1px, transparent 1.3px) center top / 2px 8px repeat-y;
}
.career-roadmap .cr-strich {
  position: absolute;
  inset: 0;
  border-radius: 2px;
  background: var(--cr-gradient);
  transform-origin: 50% 0;
}
.career-roadmap .cr-tip {
  position: absolute;
  left: 50%;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  background: #ff6b5b;
}
.career-roadmap .cr-tip::after {
  content: "";
  position: absolute;
  inset: -8px;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255, 107, 91, 0.45), rgba(255, 107, 91, 0));
}

.career-roadmap .cr-steps { position: relative; margin: 0; padding: 0; list-style: none; }
.career-roadmap .cr-step {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 56px minmax(0, 1fr);
  align-items: center;
  min-height: clamp(220px, 28vh, 290px);
}
.career-roadmap .cr-point {
  grid-column: 2;
  grid-row: 1;
  justify-self: center;
  position: relative;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--cr-base);
  outline: 1.5px solid var(--cr-points);
  transition: background 0.45s ease, outline-color 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.career-roadmap .cr-step[data-on="true"] .cr-point {
  background: #ff6b5b;
  outline-color: transparent;
  transform: scale(1.28);
}
.career-roadmap .cr-point::after {
  content: "";
  position: absolute;
  inset: -7px;
  border-radius: 50%;
  border: 1px solid #ff6b5b;
  opacity: 0;
}
.career-roadmap .cr-step:has(.cr-card:hover) .cr-point::after {
  animation: cr-ring 1.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}
@keyframes cr-ring {
  0% { opacity: 0.85; transform: scale(0.6); }
  100% { opacity: 0; transform: scale(2); }
}

.career-roadmap .cr-time {
  grid-row: 1;
  transition: color 0.4s ease;
}
.career-roadmap .cr-card-frame { grid-row: 1; width: min(100%, 420px); }
.career-roadmap .cr-right .cr-time { grid-column: 1; justify-self: end; padding-right: 22px; text-align: right; }
.career-roadmap .cr-right .cr-card-frame { grid-column: 3; justify-self: start; margin-left: 16px; }
.career-roadmap .cr-left .cr-time { grid-column: 3; justify-self: start; padding-left: 22px; text-align: left; }
.career-roadmap .cr-left .cr-card-frame { grid-column: 1; justify-self: end; margin-right: 16px; }

.career-roadmap .cr-card {
  border-radius: 20px;
  background: var(--cr-card);
  border: 1px solid rgba(244, 237, 224, 0.14);
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.3s ease;
}
.career-roadmap .cr-card:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 107, 91, 0.5);
}

.career-roadmap .cr-node {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin: 12px auto 0;
}

@media (max-width: 767px) {
  .career-roadmap .cr-head { text-align: left; padding: 32px 20px 8px; }
  .career-roadmap .cr-travel { padding: 0 20px; }
  .career-roadmap .cr-line { left: 24.5px; translate: none; }
  .career-roadmap .cr-step {
    grid-template-columns: 30px minmax(0, 1fr);
    grid-template-rows: auto auto;
    align-items: start;
    row-gap: 10px;
    min-height: 0;
    padding: 24px 0;
  }
  .career-roadmap .cr-point { grid-column: 1; grid-row: 1; justify-self: start; margin: 4px 0 0; }
  .career-roadmap .cr-right .cr-time,
  .career-roadmap .cr-left .cr-time { grid-column: 2; grid-row: 1; justify-self: start; padding: 0; text-align: left; }
  .career-roadmap .cr-right .cr-card-frame,
  .career-roadmap .cr-left .cr-card-frame { grid-column: 2; grid-row: 2; justify-self: stretch; width: 100%; margin: 0; }
  .career-roadmap .cr-node { margin: 12px 0 0 -16px; }
}

@media (prefers-reduced-motion: reduce) {
  .career-roadmap .cr-step:has(.cr-card:hover) .cr-point::after { animation: none; }
  .career-roadmap .cr-card,
  .career-roadmap .cr-point { transition: none; }
  .career-roadmap .cr-card:hover { transform: none; }
}
`

function RoadmapStepRow({ item, index, calm }) {
  const pointRef = useRef(null)
  const reached = useInView(pointRef, { margin: BRAND })
  const seen = useInView(pointRef, { once: true, margin: BRAND })

  const right = index % 2 === 0
  const shown = calm || seen
  const Icon = item.icon

  return (
    <li className={`cr-step ${right ? 'cr-right' : 'cr-left'}`} data-on={calm || reached}>
      <div className="cr-time flex flex-col gap-1">
        <span className="text-xs font-mono font-bold tracking-widest text-[#ff6b5b] uppercase">
          {item.period}
        </span>
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#c4b7a1]">
          {item.badge}
        </span>
      </div>

      <span className="cr-point" ref={pointRef} aria-hidden="true" />

      <motion.div
        className="cr-card-frame"
        initial={false}
        animate={
          shown
            ? { opacity: 1, x: 0, y: 0, scale: 1 }
            : { opacity: 0, x: right ? -20 : 20, y: 16, scale: 0.97 }
        }
        transition={{ duration: calm ? 0 : 0.75, ease: SOFT }}
        style={{ transformOrigin: right ? '0% 0%' : '100% 0%' }}
      >
        <div
          className="cr-card p-5 sm:p-6 shadow-xl min-w-0"
          onMouseEnter={() => sound.playHoverTick()}
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="p-2.5 rounded-xl bg-[#14213d] border border-[#f4ede0]/15 shrink-0">
              <Icon className="w-4 h-4 text-[#ff6b5b]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                className="font-syne font-black text-base sm:text-xl text-[#f4ede0] uppercase tracking-tight"
                style={{ overflowWrap: 'normal', wordBreak: 'normal' }}
              >
                {item.role}
              </h3>
              <span className="text-xs font-mono text-[#c4b7a1] block mb-2.5">
                {item.org}
              </span>
              <p className="text-xs sm:text-sm text-[#c4b7a1] font-light leading-relaxed font-sans">
                {item.description}
              </p>
              {item.paperUrl && (
                <a
                  href={item.paperUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="PAPER"
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#ff6b5b] hover:text-[#f4ede0] transition-colors mt-3.5 font-semibold"
                >
                  <span>Inspect Conference Paper on Civilica</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </li>
  )
}

export default function CareerRoadmap({ items }) {
  const calm = useReducedMotion() ?? false
  const id = useId().replace(/:/g, '')
  const travelRef = useRef(null)
  const endRef = useRef(null)
  const headRef = useRef(null)

  const headShown = useInView(headRef, { once: true, margin: '0px 0px -10% 0px' })
  const struck = useInView(endRef, { once: true, margin: BRAND })

  const { scrollYProgress } = useScroll({
    target: travelRef,
    offset: ['start 66%', 'end 66%'],
  })
  const strich = useTransform(scrollYProgress, [0, 1], [0, 1])
  const tip = useTransform(scrollYProgress, (v) => `${(v * 100).toFixed(2)}%`)
  const tipVisible = useTransform(scrollYProgress, [0, 0.02, 0.98, 1], [0, 1, 1, 0])

  return (
    <section
      className="career-roadmap rounded-3xl border border-[#f4ede0]/15 shadow-2xl"
      aria-labelledby={`cr-title-${id}`}
    >
      <style>{ROADMAP_STYLES}</style>

      <div className="cr-head">
        <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#ff6b5b] block mb-3">
          Chronological Track
        </span>
        <h2
          id={`cr-title-${id}`}
          ref={headRef}
          aria-label={HEAD_ROWS.map((r) => r.join(' ')).join(' ')}
          className="font-syne font-black text-[clamp(1.4rem,4.4vw,2.9rem)] uppercase tracking-tight text-[#f4ede0] leading-[1.08]"
          style={{ overflowWrap: 'normal', wordBreak: 'normal' }}
        >
          {HEAD_ROWS.map((row, rIdx) => {
            const offset = HEAD_ROWS.slice(0, rIdx).reduce((sum, r) => sum + r.length, 0)
            return (
              <span className="cr-row" key={rIdx} aria-hidden="true">
                {row.map((word, wIdx) => {
                  const n = offset + wIdx
                  return (
                    <span key={wIdx}>
                      <span className="cr-mask">
                        <motion.span
                          className="cr-word"
                          initial={false}
                          animate={calm || headShown ? { y: '0%' } : { y: '105%' }}
                          transition={{
                            duration: calm ? 0 : 0.85,
                            delay: calm ? 0 : n * 0.05,
                            ease: SOFT,
                          }}
                        >
                          {word}
                        </motion.span>
                      </span>
                      {wIdx < row.length - 1 ? ' ' : ''}
                    </span>
                  )
                })}
              </span>
            )
          })}
        </h2>
      </div>

      <div className="cr-travel" ref={travelRef}>
        <div className="cr-line" aria-hidden="true">
          <motion.div className="cr-strich" style={calm ? undefined : { scaleY: strich }} />
          {!calm && <motion.span className="cr-tip" style={{ top: tip, opacity: tipVisible }} />}
        </div>

        <ol className="cr-steps">
          {items.map((item, idx) => (
            <RoadmapStepRow key={item.period} item={item} index={idx} calm={calm} />
          ))}
        </ol>

        <div className="cr-node" ref={endRef} aria-hidden="true">
          <motion.div
            initial={false}
            animate={calm || !struck ? { scale: 1 } : { scale: [1, 1.2, 0.96, 1.08, 1] }}
            transition={{ duration: 1, ease: 'easeInOut' }}
            className="w-10 h-10 rounded-full border border-[#f4ede0]/20 bg-[#0f1a30] flex items-center justify-center shadow-lg"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5">
              <defs>
                <linearGradient id={`cr-grad-${id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff6b5b" />
                  <stop offset="1" stopColor="#f4ede0" />
                </linearGradient>
              </defs>
              <polygon
                points="12,2 22,12 12,22 2,12"
                fill="rgba(244,237,224,0.16)"
              />
              <motion.polygon
                points="12,2 22,12 12,22 2,12"
                fill={`url(#cr-grad-${id})`}
                initial={false}
                animate={{ opacity: calm || struck ? 1 : 0 }}
                transition={{ duration: calm ? 0 : 0.6, ease: 'easeOut' }}
              />
            </svg>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
