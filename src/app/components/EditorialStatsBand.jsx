'use client'

import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const LINES = ['Measured in code,', 'tested in production,', 'built to hold']

const FIGURES = [
  {
    value: 35,
    extra: '+',
    title: 'Public repositories.',
    text: 'Next.js, React, JavaScript, TypeScript and WebGL studies on GitHub.',
  },
  {
    value: 8,
    title: 'Featured builds.',
    text: 'From live Persian RTL e-commerce at gpm-studio.com to REST dashboards.',
  },
  {
    value: 71,
    extra: '%',
    title: 'Published catalyst yield.',
    text: 'Civilica #1949705 — modeling ZnO nanoparticles inside a Y-Zeolite matrix.',
  },
  {
    value: 1,
    extra: ' yr',
    title: 'Live control-room ops.',
    text: 'Monitoring multi-stream telemetry walls at Ava Company under real load.',
  },
]

const formatNumber = (n) => n.toLocaleString('en-US')

export default function EditorialStatsBand() {
  const rootRef = useRef(null)
  const columnRef = useRef(null)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    gsap.registerPlugin(ScrollTrigger)

    const ctx = gsap.context(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      const lines = gsap.utils.toArray('[data-stat-line]')
      const blocks = gsap.utils.toArray('[data-stat-block]')
      const digits = gsap.utils.toArray('[data-stat-digit]')

      if (reduced) {
        gsap.set([lines, blocks], { opacity: 1, y: 0 })
        digits.forEach((z) => {
          z.textContent = formatNumber(Number(z.dataset.statDigit)) + (z.dataset.statExtra ?? '')
        })
        return
      }

      gsap.from(lines, {
        yPercent: 115,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.09,
        scrollTrigger: { trigger: el, start: 'top 78%', once: true },
      })

      gsap.from('[data-stat-intro]', {
        opacity: 0,
        y: 18,
        duration: 0.8,
        ease: 'power3.out',
        delay: 0.3,
        scrollTrigger: { trigger: el, start: 'top 78%', once: true },
      })

      blocks.forEach((block, i) => {
        gsap.from(block, {
          opacity: 0,
          y: 26,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: block, start: 'top 88%', once: true },
          delay: i * 0.04,
        })

        const digit = block.querySelector('[data-stat-digit]')
        if (!digit) return
        const target = Number(digit.dataset.statDigit)
        const extra = digit.dataset.statExtra ?? ''
        const level = { n: 0 }
        gsap.to(level, {
          n: target,
          duration: 1.5,
          ease: 'power2.out',
          scrollTrigger: { trigger: block, start: 'top 85%', once: true },
          onUpdate: () => {
            digit.textContent = formatNumber(Math.round(level.n)) + extra
          },
        })
      })

      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px)', () => {
        gsap.to(columnRef.current, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        })
      })
      return () => mm.revert()
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={rootRef}
      aria-label="Engineering Metrics"
      className="relative z-10 w-full bg-[#0c1527] border-t border-b border-[#f4ede0]/10 px-6 py-24 md:px-14 md:py-32 overflow-hidden"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-16 md:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] md:gap-20">
        <div className="md:pt-10 min-w-0">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-[#ff6b5b] block mb-6">
            06 / By The Numbers
          </span>

          <h2
            className="font-syne font-black uppercase text-[clamp(1.65rem,3.05vw,2.7rem)] leading-[1.1] tracking-tight text-[#f4ede0]"
            style={{ overflowWrap: 'normal', wordBreak: 'normal' }}
          >
            {LINES.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <span
                  data-stat-line
                  className="block md:pl-[var(--line-indent)]"
                  style={{ '--line-indent': `${i * 0.5}em`, overflowWrap: 'normal' }}
                >
                  {line}
                </span>
              </span>
            ))}
          </h2>

          <p
            data-stat-intro
            className="mt-10 max-w-sm font-sans text-sm sm:text-base font-light leading-relaxed text-[#c4b7a1] md:mt-14"
          >
            From peer-reviewed chemical engineering research to commercial Persian RTL storefronts and WebGL scenes — every project starts with structure and ends with responsiveness.
          </p>
        </div>

        <div ref={columnRef} className="flex flex-col gap-14 md:gap-20 min-w-0">
          {FIGURES.map((z) => (
            <div key={z.title} data-stat-block className="min-w-0">
              <span
                data-stat-digit={z.value}
                data-stat-extra={z.extra ?? ''}
                className="block font-sans text-[clamp(4rem,8.5vw,7rem)] leading-[0.88] font-extralight tracking-[-0.04em] text-[#f4ede0] tabular-nums"
              >
                0{z.extra ?? ''}
              </span>
              <span className="mt-5 block max-w-xs font-sans text-xs sm:text-sm leading-relaxed text-[#c4b7a1]">
                <span className="font-mono uppercase tracking-wider text-[#ff6b5b] font-semibold">
                  {z.title}
                </span>
                <br />
                <span className="mt-1 inline-block">{z.text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
