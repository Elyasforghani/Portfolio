'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useReducedMotion } from 'framer-motion'
import { Waves } from 'lucide-react'

const SURFACES = [
  { id: 'apollo', label: 'Apollo Marble', src: '/images/statues/apollo.jpg' },
  { id: 'gpm', label: 'GPM Storefront', src: '/images/projects/gpm-studio/gpm-main.webp' },
  { id: 'hercules', label: 'Hercules Torso', src: '/images/statues/hercules.jpg' },
]

const VERT = `
precision highp float;
attribute vec2 a_position;
uniform vec2 u_texel;
varying vec2 vUv, vL, vR, vT, vB;
void main () {
  vUv = .5 * (a_position + 1.);
  vL = vUv - vec2(u_texel.x, 0.);
  vR = vUv + vec2(u_texel.x, 0.);
  vT = vUv + vec2(0., u_texel.y);
  vB = vUv - vec2(0., u_texel.y);
  gl_Position = vec4(a_position, 0., 1.);
}`

const F_ADVECT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D u_velocity, u_input;
uniform vec2 u_texel, u_out_texel;
uniform float u_dt, u_dissipation;
vec4 bilerp (sampler2D s, vec2 uv, vec2 ts) {
  vec2 st = uv / ts - .5;
  vec2 i = floor(st); vec2 f = fract(st);
  vec4 a = texture2D(s, (i + vec2(.5,.5)) * ts);
  vec4 b = texture2D(s, (i + vec2(1.5,.5)) * ts);
  vec4 c = texture2D(s, (i + vec2(.5,1.5)) * ts);
  vec4 d = texture2D(s, (i + vec2(1.5,1.5)) * ts);
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
void main () {
  vec2 coord = vUv - u_dt * bilerp(u_velocity, vUv, u_texel).xy * u_texel;
  gl_FragColor = u_dissipation * bilerp(u_input, coord, u_out_texel);
}`

const F_DIVERGENCE = `
precision highp float;
varying vec2 vL, vR, vT, vB;
uniform sampler2D u_velocity;
void main () {
  float L = texture2D(u_velocity, vL).x;
  float R = texture2D(u_velocity, vR).x;
  float T = texture2D(u_velocity, vT).y;
  float B = texture2D(u_velocity, vB).y;
  gl_FragColor = vec4(.25 * (R - L + T - B), 0., 0., 1.);
}`

const F_PRESSURE = `
precision highp float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D u_pressure, u_divergence;
void main () {
  float L = texture2D(u_pressure, vL).x;
  float R = texture2D(u_pressure, vR).x;
  float T = texture2D(u_pressure, vT).x;
  float B = texture2D(u_pressure, vB).x;
  float div = texture2D(u_divergence, vUv).x;
  gl_FragColor = vec4((L + R + B + T - div) * .25, 0., 0., 1.);
}`

const F_GRADIENT = `
precision highp float;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D u_pressure, u_velocity;
void main () {
  float L = texture2D(u_pressure, vL).x;
  float R = texture2D(u_pressure, vR).x;
  float T = texture2D(u_pressure, vT).x;
  float B = texture2D(u_pressure, vB).x;
  vec2 v = texture2D(u_velocity, vUv).xy - vec2(R - L, T - B);
  gl_FragColor = vec4(v, 0., 1.);
}`

const F_SPLAT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D u_input;
uniform float u_ratio, u_size;
uniform vec3 u_value;
uniform vec2 u_point;
void main () {
  vec2 p = vUv - u_point;
  p.x *= u_ratio;
  vec3 splat = .6 * pow(2., -dot(p, p) / u_size) * u_value;
  gl_FragColor = vec4(texture2D(u_input, vUv).xyz + splat, 1.);
}`

const F_OUTPUT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D u_output, u_velocity, u_image;
uniform float u_ratio, u_img_ratio, u_power;
void main () {
  float offset = texture2D(u_output, vUv).r;
  vec2 velocity = texture2D(u_velocity, vUv).xy + .001;

  vec2 uv = vUv - .5;
  if (u_ratio > u_img_ratio) uv.y *= u_img_ratio / u_ratio;
  else uv.x *= u_ratio / u_img_ratio;
  uv += .5;

  uv -= 2. * u_power * normalize(velocity) * offset;
  vec2 c = clamp(uv, 0., 1.);
  gl_FragColor = vec4(texture2D(u_image, vec2(c.x, 1. - c.y)).rgb, 1.);
}`

export default function FluidShaderShowcase({ intensity = 48, cursorSize = 58 }) {
  const reduce = useReducedMotion()
  const [surface, setSurface] = useState(SURFACES[0])
  const [webglFailed, setWebglFailed] = useState(false)
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const imageTexRef = useRef(null)
  const imgRatioRef = useRef(1)
  const glRef = useRef(null)

  // Initialize Navier-Stokes WebGL simulation once
  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!box || !canvas || reduce) return

    const gl = canvas.getContext('webgl', { alpha: true })
    if (!gl) {
      queueMicrotask(() => setWebglFailed(true))
      return
    }
    glRef.current = gl

    const floatExt = gl.getExtension('OES_texture_float')
    gl.getExtension('OES_texture_float_linear')
    const halfFloatExt = gl.getExtension('OES_texture_half_float')
    gl.getExtension('OES_texture_half_float_linear')

    const texType = floatExt
      ? gl.FLOAT
      : halfFloatExt
        ? halfFloatExt.HALF_FLOAT_OES
        : gl.UNSIGNED_BYTE

    gl.clearColor(0, 0, 0, 0)

    const power = intensity / 100
    const cursorPower = 5 + (power - 0.1) * 50

    const shaders = []
    const programs = []
    const fieldTargets = []

    const disposeFieldTargets = () => {
      while (fieldTargets.length > 0) {
        const t = fieldTargets.pop()
        gl.deleteTexture(t.tex)
        gl.deleteFramebuffer(t.fbo)
      }
    }

    const compile = (src, type) => {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      shaders.push(sh)
      return sh
    }

    const build = (fs) => {
      const p = gl.createProgram()
      gl.attachShader(p, compile(VERT, gl.VERTEX_SHADER))
      gl.attachShader(p, compile(fs, gl.FRAGMENT_SHADER))
      gl.bindAttribLocation(p, 0, 'a_position')
      gl.linkProgram(p)
      programs.push(p)
      const u = {}
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
      for (let i = 0; i < n; i++) {
        const a = gl.getActiveUniform(p, i)
        if (a) u[a.name] = gl.getUniformLocation(p, a.name)
      }
      return { p, u }
    }

    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW)

    const idx = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW)

    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.enableVertexAttribArray(0)

    const makeTarget = (w, h, typeOverride = texType) => {
      const tex = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, typeOverride, null)
      const fbo = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
      gl.viewport(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const target = {
        fbo,
        tex,
        w,
        h,
        ok: status === gl.FRAMEBUFFER_COMPLETE,
        attach(i) {
          gl.activeTexture(gl.TEXTURE0 + i)
          gl.bindTexture(gl.TEXTURE_2D, tex)
          return i
        },
      }
      fieldTargets.push(target)
      return target
    }

    const probe = makeTarget(2, 2, texType)
    let activeTexType = texType
    if (!probe.ok && halfFloatExt && texType !== halfFloatExt.HALF_FLOAT_OES) {
      const halfProbe = makeTarget(2, 2, halfFloatExt.HALF_FLOAT_OES)
      if (halfProbe.ok) activeTexType = halfFloatExt.HALF_FLOAT_OES
      else {
        disposeFieldTargets()
        queueMicrotask(() => setWebglFailed(true))
        return
      }
    } else if (!probe.ok) {
      disposeFieldTargets()
      queueMicrotask(() => setWebglFailed(true))
      return
    }
    disposeFieldTargets()

    const makePair = (w, h) => {
      let a = makeTarget(w, h, activeTexType)
      let b = makeTarget(w, h, activeTexType)
      return {
        tx: 1 / w,
        ty: 1 / h,
        read: () => a,
        write: () => b,
        swap() {
          const t = a
          a = b
          b = t
        },
      }
    }

    const blit = (target) => {
      if (target) {
        gl.viewport(0, 0, target.w, target.h)
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo)
      } else {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)
    }

    const splat = build(F_SPLAT)
    const diverge = build(F_DIVERGENCE)
    const pressureP = build(F_PRESSURE)
    const gradient = build(F_GRADIENT)
    const advect = build(F_ADVECT)
    const display = build(F_OUTPUT)

    let field = { w: 2, h: 2 }
    let color
    let velocity
    let divergence
    let pressure

    const resize = () => {
      disposeFieldTargets()
      const dpr = Math.min(1.75, window.devicePixelRatio || 1)
      const w = box.clientWidth || 400
      const h = box.clientHeight || 360
      canvas.width = Math.max(2, Math.round(w * dpr))
      canvas.height = Math.max(2, Math.round(h * dpr))
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      const base = 192
      field = { w: Math.max(2, Math.round(base * (w / Math.max(1, h)))), h: base }
      color = makePair(field.w, field.h)
      velocity = makePair(field.w, field.h)
      divergence = makeTarget(field.w, field.h, activeTexType)
      pressure = makePair(field.w, field.h)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(box)

    const pointer = { x: 0, y: 0, dx: 0, dy: 0, moved: false }
    let over = false
    const onEnter = (e) => {
      over = true
      const r = box.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const onLeave = () => {
      over = false
      pointer.moved = false
    }
    const onMove = (e) => {
      if (!over) return
      const r = box.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      pointer.dx = 6 * (x - pointer.x)
      pointer.dy = 6 * (y - pointer.y)
      pointer.x = x
      pointer.y = y
      pointer.moved = true
    }
    box.addEventListener('pointerenter', onEnter)
    box.addEventListener('pointerleave', onLeave)
    box.addEventListener('pointermove', onMove)

    let raf = 0
    let isInView = true
    let isPageVisible = !document.hidden
    const dt = 1 / 60

    const stopLoop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    const frame = () => {
      if (!isInView || !isPageVisible) {
        stopLoop()
        return
      }
      const ratio = box.clientWidth / Math.max(1, box.clientHeight)

      if (pointer.moved) {
        pointer.moved = false
        const u = pointer.x / Math.max(1, box.clientWidth)
        const v = 1 - pointer.y / Math.max(1, box.clientHeight)
        const rr = cursorSize / Math.max(1, box.clientHeight)

        gl.useProgram(splat.p)
        gl.uniform1f(splat.u.u_ratio, ratio)
        gl.uniform2f(splat.u.u_point, u, v)
        gl.uniform1f(splat.u.u_size, rr * rr)
        gl.uniform1i(splat.u.u_input, velocity.read().attach(1))
        gl.uniform3f(splat.u.u_value, pointer.dx, -pointer.dy, 0)
        blit(velocity.write())
        velocity.swap()

        gl.uniform1i(splat.u.u_input, color.read().attach(1))
        gl.uniform3f(splat.u.u_value, cursorPower * 0.001, 0, 0)
        blit(color.write())
        color.swap()
      }

      gl.useProgram(diverge.p)
      gl.uniform2f(diverge.u.u_texel, velocity.tx, velocity.ty)
      gl.uniform1i(diverge.u.u_velocity, velocity.read().attach(1))
      blit(divergence)

      gl.useProgram(pressureP.p)
      gl.uniform2f(pressureP.u.u_texel, velocity.tx, velocity.ty)
      gl.uniform1i(pressureP.u.u_divergence, divergence.attach(1))
      for (let i = 0; i < 12; i++) {
        gl.uniform1i(pressureP.u.u_pressure, pressure.read().attach(2))
        blit(pressure.write())
        pressure.swap()
      }

      gl.useProgram(gradient.p)
      gl.uniform2f(gradient.u.u_texel, velocity.tx, velocity.ty)
      gl.uniform1i(gradient.u.u_pressure, pressure.read().attach(1))
      gl.uniform1i(gradient.u.u_velocity, velocity.read().attach(2))
      blit(velocity.write())
      velocity.swap()

      gl.useProgram(advect.p)
      gl.uniform2f(advect.u.u_texel, velocity.tx, velocity.ty)
      gl.uniform2f(advect.u.u_out_texel, velocity.tx, velocity.ty)
      gl.uniform1i(advect.u.u_velocity, velocity.read().attach(1))
      gl.uniform1i(advect.u.u_input, velocity.read().attach(1))
      gl.uniform1f(advect.u.u_dt, dt)
      gl.uniform1f(advect.u.u_dissipation, 0.97)
      blit(velocity.write())
      velocity.swap()

      gl.uniform2f(advect.u.u_out_texel, color.tx, color.ty)
      gl.uniform1i(advect.u.u_input, color.read().attach(2))
      gl.uniform1f(advect.u.u_dt, 8 * dt)
      gl.uniform1f(advect.u.u_dissipation, 0.98)
      blit(color.write())
      color.swap()

      gl.useProgram(display.p)
      gl.uniform1f(display.u.u_ratio, ratio)
      gl.uniform1f(display.u.u_img_ratio, imgRatioRef.current)
      gl.uniform1f(display.u.u_power, power)
      gl.uniform1i(display.u.u_velocity, velocity.read().attach(2))
      gl.uniform1i(display.u.u_output, color.read().attach(1))
      if (imageTexRef.current) {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, imageTexRef.current)
        gl.uniform1i(display.u.u_image, 0)
      }
      blit(null)

      raf = requestAnimationFrame(frame)
    }

    const syncLoop = () => {
      if (isInView && isPageVisible && !raf) {
        raf = requestAnimationFrame(frame)
      } else if ((!isInView || !isPageVisible) && raf) {
        stopLoop()
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting
        syncLoop()
      },
      { threshold: 0.05 }
    )
    observer.observe(box)

    const onVisibility = () => {
      isPageVisible = !document.hidden
      syncLoop()
    }
    document.addEventListener('visibilitychange', onVisibility)

    raf = requestAnimationFrame(frame)

    return () => {
      stopLoop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      ro.disconnect()
      box.removeEventListener('pointerenter', onEnter)
      box.removeEventListener('pointerleave', onLeave)
      box.removeEventListener('pointermove', onMove)
      disposeFieldTargets()
      if (imageTexRef.current) {
        gl.deleteTexture(imageTexRef.current)
        imageTexRef.current = null
      }
      programs.forEach((p) => gl.deleteProgram(p))
      shaders.forEach((s) => gl.deleteShader(s))
      gl.deleteBuffer(quad)
      gl.deleteBuffer(idx)
      glRef.current = null
    }
  }, [intensity, cursorSize, reduce])

  // Load or swap surface texture cleanly when user switches image
  useEffect(() => {
    const gl = glRef.current
    if (!gl || reduce || webglFailed) return

    let cancelled = false
    const img = new window.Image()
    img.src = surface.src
    img.onload = () => {
      if (cancelled || !glRef.current) return
      imgRatioRef.current = img.naturalWidth / Math.max(1, img.naturalHeight)
      if (imageTexRef.current) {
        gl.deleteTexture(imageTexRef.current)
      }
      const tex = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      imageTexRef.current = tex
    }

    return () => {
      cancelled = true
    }
  }, [surface.src, reduce, webglFailed])

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-[#0f1a30]/90 border border-[#f4ede0]/15 shadow-2xl min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-widest text-[#c4b7a1] mb-2">
            <span className="font-bold text-[#f4ede0]">Experiment 05</span>
            <span>&bull;</span>
            <span className="text-[#ff6b5b] flex items-center gap-1 font-semibold">
              <Waves className="w-3.5 h-3.5" aria-hidden="true" /> GLSL Navier-Stokes Shader
            </span>
          </div>
          <h2 className="font-syne font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#f4ede0]">
            Fluid Image Advection
          </h2>
          <p className="text-xs sm:text-sm text-[#c4b7a1] font-light mt-1 max-w-2xl">
            WebGL fragment pipeline solving velocity splats, divergence, Jacobi pressure iteration, and UV advection in real time as you sweep your cursor across the frame.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Shader surface source">
          {SURFACES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSurface(item)}
              aria-pressed={surface.id === item.id}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                surface.id === item.id
                  ? 'bg-[#ff6b5b] text-[#14213d] font-bold'
                  : 'bg-[#14213d] border border-[#f4ede0]/15 text-[#c4b7a1] hover:text-[#f4ede0] hover:border-[#ff6b5b]/40'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={boxRef}
        className="relative h-[340px] sm:h-[420px] w-full overflow-hidden rounded-2xl border border-[#f4ede0]/15 bg-[#0c1527] shadow-inner"
      >
        {reduce || webglFailed ? (
          <Image
            src={surface.src}
            alt={surface.label}
            fill
            sizes="(max-width: 1024px) 100vw, 80vw"
            className="object-cover"
          />
        ) : (
          <canvas ref={canvasRef} className="block h-full w-full cursor-crosshair" />
        )}
        <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#0c1527]/80 backdrop-blur-md border border-[#f4ede0]/15 text-[11px] font-mono text-[#c4b7a1] uppercase tracking-wider pointer-events-none">
          {reduce || webglFailed ? surface.label : 'Interactive: Sweep cursor to advect fluid field'}
        </div>
      </div>
    </div>
  )
}
