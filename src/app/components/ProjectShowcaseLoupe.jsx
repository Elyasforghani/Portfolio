'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { Search } from 'lucide-react'

const SIZE = 168
const ZOOM = 2.2

export default function ProjectShowcaseLoupe({ src, alt, highlight }) {
  const reduce = useReducedMotion()
  const boxRef = useRef(null)
  const [active, setActive] = useState(false)
  const [box, setBox] = useState({ w: 0, h: 0 })

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 320, damping: 34, mass: 0.5 })
  const sy = useSpring(y, { stiffness: 320, damping: 34, mass: 0.5 })

  const copyX = useTransform(sx, (v) => SIZE / 2 - v * ZOOM)
  const copyY = useTransform(sy, (v) => SIZE / 2 - v * ZOOM)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const updateSize = () => {
      const r = el.getBoundingClientRect()
      setBox((prev) => (prev.w === r.width && prev.h === r.height ? prev : { w: r.width, h: r.height }))
    }
    updateSize()
    const ro = new ResizeObserver(updateSize)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const snapTo = (nx, ny) => {
    x.jump(nx)
    y.jump(ny)
    sx.jump(nx)
    sy.jump(ny)
  }

  const handleMove = (e) => {
    if (e.pointerType === 'touch') return
    const r = boxRef.current?.getBoundingClientRect()
    if (!r) return
    if (r.width !== box.w || r.height !== box.h) {
      setBox({ w: r.width, h: r.height })
    }
    const nx = e.clientX - r.left
    const ny = e.clientY - r.top
    if (!active) {
      snapTo(nx, ny)
      setActive(true)
    } else {
      x.set(nx)
      y.set(ny)
    }
  }

  const handleEnter = (e) => {
    if (e.pointerType === 'touch') return
    const r = boxRef.current?.getBoundingClientRect()
    if (r) {
      setBox({ w: r.width, h: r.height })
      snapTo(e.clientX - r.left, e.clientY - r.top)
    }
    setActive(true)
  }

  return (
    <div
      ref={boxRef}
      data-cursor="INSPECT"
      onPointerEnter={handleEnter}
      onPointerLeave={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      onPointerMove={handleMove}
      className="relative aspect-16/9 w-full overflow-hidden rounded-3xl border border-[#f4ede0]/15 bg-[#0c1527] shadow-2xl mb-16 select-none"
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes="100vw"
        priority
        className="object-cover filter brightness-95"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c1527]/90 via-transparent to-transparent pointer-events-none" />

      {!reduce && box.w > 0 && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.72 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={{
            x: sx,
            y: sy,
            width: SIZE,
            height: SIZE,
            marginLeft: -SIZE / 2,
            marginTop: -SIZE / 2,
          }}
          className="pointer-events-none absolute left-0 top-0 z-20 hidden md:block overflow-hidden rounded-full ring-2 ring-[#ff6b5b]/80 shadow-[0_12px_40px_rgba(12,21,39,0.85)] bg-[#0c1527]"
        >
          <motion.div
            style={{
              x: copyX,
              y: copyY,
              width: box.w * ZOOM,
              height: box.h * ZOOM,
            }}
            className="relative"
          >
            <Image
              src={src}
              alt=""
              fill
              unoptimized
              sizes="100vw"
              draggable={false}
              className="object-cover"
            />
          </motion.div>
        </motion.div>
      )}

      <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 z-10 flex items-center justify-between gap-3 flex-wrap pointer-events-none">
        {highlight && (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider bg-[#0c1527]/90 backdrop-blur-md text-[#f4ede0] border border-[#f4ede0]/15">
            {highlight}
          </span>
        )}
        {!reduce && (
          <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-[0.16em] bg-[#0c1527]/85 backdrop-blur-md text-[#ff6b5b] border border-[#ff6b5b]/30">
            <Search className="w-3 h-3" aria-hidden="true" />
            <span>Move to inspect {ZOOM}×</span>
          </span>
        )}
      </div>
    </div>
  )
}
