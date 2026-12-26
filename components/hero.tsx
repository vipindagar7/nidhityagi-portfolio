"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { Download } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useTheme } from "next-themes"

import type { PenState } from "@/components/hero-pencil"
import { Highlighter } from "@/components/magicui/highlighter"
import { Button } from "@/components/ui/button"
import { site } from "@/content/site"

gsap.registerPlugin(useGSAP, ScrollTrigger)

const HeroPencil = dynamic(() => import("@/components/hero-pencil"), { ssr: false })

/* The curve on the page. Its slope is zero exactly at x = 1 and x = 3. */
const f = (x: number) => x ** 3 - 6 * x ** 2 + 9 * x + 1
const slope = (x: number) => 3 * x ** 2 - 12 * x + 9
const X0 = -0.12
const X1 = 4.18
const PEAK = 1
const VALLEY = 3
const SAMPLES = 240

type Stage = { left: number; top: number; ox: number; oy: number; ux: number; uy: number; w: number; h: number; W: number; H: number }

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const ink = useRef<SVGPathElement>(null)
  const tangent = useRef<SVGLineElement>(null)
  const dot = useRef<SVGCircleElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const pen = useRef<PenState>({ x: 0, y: 0, lean: 0, ready: false, invalidate: null })
  const motionState = useRef({ x: X0, target: X0, furthest: X0, dragging: false })
  const [stage, setStage] = useState<Stage | null>(null)
  const [found, setFound] = useState({ peak: false, valley: false })
  const [webgl, setWebgl] = useState(false)
  const [visible, setVisible] = useState(true)
  const { resolvedTheme } = useTheme()
  const still = useReducedMotion() ?? false

  useEffect(() => {
    try {
      setWebgl(!!document.createElement("canvas").getContext("webgl2"))
    } catch {
      setWebgl(false)
    }
  }, [])

  // stop drawing once the page has scrolled past
  useEffect(() => {
    if (!panel.current) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    io.observe(panel.current)
    return () => io.disconnect()
  }, [])

  // Fit the graph to the printed squares: the axes sit on grid lines.
  useEffect(() => {
    const box = panel.current
    const el = area.current
    if (!box || !el) return
    const measure = () => {
      const p = box.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const cell = parseFloat(getComputedStyle(box).backgroundSize) || 24
      const left = r.left - p.left
      const top = r.top - p.top
      const snap = (n: number) => Math.round(n / cell) * cell
      const ux = Math.max(cell * 2, Math.floor(r.width / 4.7 / cell) * cell)
      const uy = Math.max(cell, Math.floor(r.height / 8.1 / cell) * cell)
      const ox = snap(left + (r.width - ux * 4.4) / 2 + ux * 0.15) - left
      const oy = snap(top + (r.height + uy * 7) / 2) - top
      setStage({ left, top, ox, oy, ux, uy, w: r.width, h: r.height, W: p.width, H: p.height })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const curve = useMemo(() => {
    if (!stage) return null
    const pts = Array.from({ length: SAMPLES + 1 }, (_, i) => {
      const x = X0 + ((X1 - X0) * i) / SAMPLES
      return [stage.ox + x * stage.ux, stage.oy - f(x) * stage.uy] as const
    })
    const lengths = [0]
    for (let i = 1; i < pts.length; i++)
      lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    return { d: "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L"), lengths }
  }, [stage])

  const draw = useCallback(() => {
    if (!stage || !curve) return
    const m = motionState.current
    const x = m.x
    m.furthest = Math.max(m.furthest, x)
    const px = stage.ox + x * stage.ux
    const py = stage.oy - f(x) * stage.uy
    const k = ((m.furthest - X0) / (X1 - X0)) * SAMPLES
    const i = Math.min(SAMPLES - 1, Math.floor(k))
    const total = curve.lengths[SAMPLES]
    const inked = curve.lengths[i] + (curve.lengths[i + 1] - curve.lengths[i]) * (k - i)
    if (ink.current) {
      ink.current.style.strokeDasharray = `${inked} ${total + 10}`
    }
    const angle = Math.atan2(slope(x) * stage.uy, stage.ux)
    const reach = Math.min(stage.ux * 0.85, 90)
    tangent.current?.setAttribute("x1", String(px - Math.cos(angle) * reach))
    tangent.current?.setAttribute("y1", String(py + Math.sin(angle) * reach))
    tangent.current?.setAttribute("x2", String(px + Math.cos(angle) * reach))
    tangent.current?.setAttribute("y2", String(py - Math.sin(angle) * reach))
    dot.current?.setAttribute("cx", String(px))
    dot.current?.setAttribute("cy", String(py))
    const s = slope(x)
    const shown = Math.abs(s) < 0.05 ? "0" : s.toFixed(1).replace("-", "−")
    if (readout.current) readout.current.textContent = shown
    area.current?.setAttribute("aria-valuenow", x.toFixed(2))
    area.current?.setAttribute("aria-valuetext", `x is ${x.toFixed(1)}, slope is ${shown}`)

    pen.current.x = stage.left + px
    pen.current.y = stage.top + py
    pen.current.ready = true
    pen.current.invalidate?.()

    setFound((was) => {
      const peak = was.peak || m.furthest >= PEAK - 0.02
      const valley = was.valley || m.furthest >= VALLEY - 0.02
      return peak === was.peak && valley === was.valley ? was : { peak, valley }
    })
  }, [stage, curve])

  // Move the pencil. Nothing runs while it rests.
  useEffect(() => {
    if (!stage) return
    draw()
    const m = motionState.current
    if (m.target === X0) m.target = PEAK
    const tick = (_: number, delta: number) => {
      const gap = m.target - m.x
      if (Math.abs(gap) < 0.0006) {
        if (m.x === m.target) return
        m.x = m.target
      } else {
        const dt = Math.min(delta, 50) / 1000
        const step = gap * (1 - Math.exp(-(m.dragging ? 16 : 5) * dt))
        const most = 1.5 * dt
        m.x += still || m.dragging ? (still ? gap : step) : Math.max(-most, Math.min(most, step))
      }
      pen.current.lean += (Math.max(-1, Math.min(1, gap * 1.6)) - pen.current.lean) * 0.12
      draw()
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [stage, draw, still])

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          if (motionState.current.dragging) return
          motionState.current.target = PEAK + Math.min(self.progress / 0.88, 1) * (X1 - PEAK)
        },
      })
    },
    { scope: root },
  )

  const moveTo = (x: number) => {
    motionState.current.target = Math.max(X0, Math.min(X1, x))
  }
  const fromPointer = (e: React.PointerEvent) => {
    if (!stage) return
    const r = e.currentTarget.getBoundingClientRect()
    moveTo((e.clientX - r.left - stage.ox) / stage.ux)
  }

  const at = (x: number, y: number) =>
    stage ? { left: stage.ox + x * stage.ux, top: stage.oy - y * stage.uy } : undefined

  return (
    <section ref={root} id="top" aria-label="Introduction" className="relative h-[210svh]">
      <div
        ref={panel}
        className="graph-paper sticky top-0 h-svh min-h-[40rem] overflow-hidden bg-background"
      >
        <div className="shell relative grid h-full grid-rows-[auto_minmax(0,1fr)] gap-y-4 pt-20 pb-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:grid-rows-1 lg:items-center lg:gap-x-12 lg:pt-20 lg:pb-8">
          <div className="relative z-20">
            <h1 className="text-[clamp(3.25rem,8vw,7rem)] leading-[0.98] tracking-[-0.03em]">{site.name}</h1>
            <p className="mt-4 max-w-[31rem] text-lg leading-snug lg:mt-7 lg:text-[1.375rem] lg:leading-[1.45]">
              <Intro text={site.intro} />
            </p>
            <div className="mt-5 flex flex-wrap gap-3 lg:mt-9">
              <Button asChild size="lg" className="h-12 px-5 text-base sm:px-6">
                <a href="#puzzle">Solve one with me</a>
              </Button>
              {site.cv ? (
                <Button asChild size="lg" variant="outline" className="h-12 border-foreground/50 bg-background px-6 text-base shadow-none">
                  <a href={site.cv} download>
                    <Download /> Download CV
                  </a>
                </Button>
              ) : (
                <Button asChild size="lg" variant="outline" className="h-12 border-foreground/50 bg-background px-5 text-base shadow-none sm:px-6 dark:border-foreground/50 dark:bg-background">
                  <a href="#teaching">What I teach</a>
                </Button>
              )}
            </div>
          </div>

          <div className="flex h-full min-h-0 flex-col lg:h-[min(76svh,42rem)]">
            <div
              ref={area}
              role="slider"
              tabIndex={0}
              aria-label="Move the pencil along the curve"
              aria-valuemin={X0}
              aria-valuemax={X1}
              aria-valuenow={X0}
              className="relative z-20 min-h-0 flex-1 cursor-grab touch-pan-y rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                motionState.current.dragging = true
                fromPointer(e)
              }}
              onPointerMove={(e) => motionState.current.dragging && fromPointer(e)}
              onPointerUp={() => (motionState.current.dragging = false)}
              onPointerCancel={() => (motionState.current.dragging = false)}
              onKeyDown={(e) => {
                const step = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1 }[e.key]
                if (step === undefined) return
                e.preventDefault()
                moveTo(Math.round((motionState.current.target + step) * 10) / 10)
              }}
            >
              {stage && curve && (
                <>
                  <svg width={stage.w} height={stage.h} className="absolute inset-0 overflow-visible" fill="none" aria-hidden="true">
                    <g className="stroke-foreground" strokeWidth="1.75" strokeLinecap="round">
                      <path d={`M${stage.ox - stage.ux * 0.3} ${stage.oy}H${stage.ox + stage.ux * 4.4}`} />
                      <path d={`M${stage.ox} ${stage.oy + stage.uy * 0.5}V${stage.oy - stage.uy * 7.4}`} />
                      {[1, 2, 3, 4].map((x) => (
                        <path key={x} d={`M${stage.ox + x * stage.ux} ${stage.oy - 5}v10`} />
                      ))}
                    </g>
                    <g className="fill-foreground font-hand text-base" textAnchor="middle">
                      {[1, 2, 3, 4].map((x) => (
                        <text key={x} x={stage.ox + x * stage.ux} y={stage.oy + 24}>
                          {x}
                        </text>
                      ))}
                    </g>
                    <path d={curve.d} className="stroke-foreground/30" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
                    <line ref={tangent} className="stroke-pen" strokeWidth="2.5" strokeDasharray="8 6" strokeLinecap="round" />
                    <path ref={ink} d={curve.d} className="stroke-foreground" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    <circle ref={dot} r={webgl ? 3 : 8} className="fill-pen" />
                  </svg>
                  <AnimatePresence>
                    {found.peak && stage.uy >= 24 && (
                      <StickyFlag key="peak" style={{ ...at(0.12, 7.35), width: Math.max(stage.ux * 1.05, 92) }} tilt={-5} still={still}>
                        Slope is 0. A peak!
                      </StickyFlag>
                    )}
                    {found.valley && stage.uy >= 24 && (
                      <StickyFlag key="valley" pink style={{ ...at(3.55, 1.95), width: Math.max(stage.ux * 0.95, 88) }} tilt={4} still={still}>
                        0 again. A valley.
                      </StickyFlag>
                    )}
                  </AnimatePresence>
                </>
              )}
            </div>
            <p className="relative z-20 mt-1 text-[0.9375rem] leading-snug lg:text-base">
              Scroll, or drag the pencil. Slope at the tip:{" "}
              <span ref={readout} className="inline-block min-w-[3ch] font-hand text-xl leading-none font-bold text-pen">
                0
              </span>
            </p>
          </div>
        </div>
        {webgl && stage && (
          <HeroPencil pen={pen} dark={resolvedTheme === "dark"} visible={visible} />
        )}
      </div>
    </section>
  )
}

function Intro({ text }: { text: string }) {
  return text.split(/(==[^=]+==)/g).map((part, i) =>
    part.startsWith("==") ? (
      <Highlighter key={i} color="var(--highlight)" iterations={1} animationDuration={900} isView>
        <span className="relative">{part.slice(2, -2)}</span>
      </Highlighter>
    ) : (
      part
    ),
  )
}

function StickyFlag({
  children,
  style,
  tilt,
  pink,
  still,
}: {
  children: React.ReactNode
  style: React.CSSProperties
  tilt: number
  pink?: boolean
  still: boolean
}) {
  return (
    <motion.div
      initial={still ? false : { opacity: 0, scale: 1.5, rotate: tilt * 4, y: -30 }}
      animate={{ opacity: 1, scale: 1, rotate: tilt, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      style={style}
      className={`sticky-note pointer-events-none absolute px-3 pt-2.5 pb-3 font-hand text-[0.9375rem] leading-tight text-[#1d2a80] xl:px-4 xl:pt-4 xl:pb-5 xl:text-xl xl:leading-tight ${pink ? "[--note:#ffb3cb]" : "[--note:#ffd93b]"}`}
    >
      {children}
    </motion.div>
  )
}
