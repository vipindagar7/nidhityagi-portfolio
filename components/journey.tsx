"use client"

import { useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

import type { Milestone } from "@/content/site"
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP, ScrollTrigger)

type Point = { x: number; y: number }

/** A pen line that swings through each milestone in turn. */
function penPath(points: Point[], height: number) {
  if (!points.length) return ""
  const first = points[0]
  const last = points[points.length - 1]
  const all = [{ x: first.x, y: 0 }, ...points, { x: last.x, y: height }]
  return all
    .map((p, i) => {
      if (i === 0) return `M${p.x} ${p.y}`
      const q = all[i - 1]
      const m = (p.y + q.y) / 2
      return `C${q.x} ${m} ${p.x} ${m} ${p.x} ${p.y}`
    })
    .join("")
}

export function Journey({
  milestones,
  training,
}: {
  milestones: Milestone[]
  training?: { title: string; topics: string[] }
}) {
  const root = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const bead = useRef<SVGCircleElement>(null)
  const [layout, setLayout] = useState({ width: 0, height: 0, points: [] as Point[] })
  const [reached, setReached] = useState(-1)

  // measure where the rows sit so the curve passes through every one
  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const measure = () => {
        const box = el.getBoundingClientRect()
        const points = [...el.querySelectorAll<HTMLElement>("[data-stop]")].map((dot) => {
          const r = dot.getBoundingClientRect()
          return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }
        })
        setLayout({ width: box.width, height: box.height, points })
      }
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    },
    { scope: root },
  )

  useGSAP(
    () => {
      const line = path.current
      if (!line || !layout.points.length) return
      const length = line.getTotalLength()
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length })

      const draw = (progress: number) => {
        const at = length * progress
        const p = line.getPointAtLength(at)
        line.style.strokeDashoffset = String(length - at)
        bead.current?.setAttribute("cx", String(p.x))
        bead.current?.setAttribute("cy", String(p.y))
        setReached(layout.points.filter((s) => s.y <= p.y + 2).length - 1)
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        draw(1)
        return
      }
      draw(0)
      const state = { p: 0 }
      gsap.to(state, {
        p: 1,
        ease: "none",
        onUpdate: () => draw(state.p),
        scrollTrigger: { trigger: root.current, start: "top 65%", end: "bottom 60%", scrub: 0.4 },
      })
    },
    { scope: root, dependencies: [layout], revertOnUpdate: true },
  )

  const d = penPath(layout.points, layout.height)

  return (
    <section id="journey" aria-labelledby="journey-title" className="graph-paper bg-background">
      <div className="shell py-20 md:py-28">
        <h2 id="journey-title" className="section-title">
          How I got here
        </h2>
        <div ref={root} className="relative mt-10 md:mt-4">
          {layout.height > 0 && (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-visible"
              width={layout.width}
              height={layout.height}
              fill="none"
            >
              <path d={d} className="stroke-foreground/35" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
              <path ref={path} d={d} className="stroke-foreground" strokeWidth="4" strokeLinecap="round" />
              <circle ref={bead} r="8" className="fill-pen" />
            </svg>
          )}
          <ol>
            {milestones.map((m, i) => {
              const right = i % 2 === 1
              return (
                <li
                  key={m.period + m.title}
                  className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-7 md:min-h-44 md:grid-cols-[minmax(0,1fr)_14rem_minmax(0,1fr)] md:items-center md:gap-x-8 md:py-4"
                >
                  <span
                    data-stop
                    className={cn(
                      "z-10 col-start-1 row-start-1 mt-1.5 size-5 rounded-full border-[3px] border-foreground transition-colors duration-300 md:col-start-2 md:mt-0",
                      reached >= i ? "bg-sun" : "bg-background",
                      right ? "justify-self-end" : "justify-self-start",
                    )}
                  />
                  <div
                    className={cn(
                      "col-start-2 row-start-1 transition-opacity duration-500",
                      right ? "md:col-start-3" : "md:col-start-1 md:text-right",
                      reached >= i ? "opacity-100" : "opacity-65",
                    )}
                  >
                    <p className="font-hand text-xl leading-tight text-pen">{m.period}</p>
                    <h3 className="mt-0.5 text-2xl leading-tight md:text-[1.75rem]">{m.title}</h3>
                    <p className="mt-1.5 leading-snug">{m.place}</p>
                    {m.note && <p className="leading-snug text-muted-foreground">{m.note}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
        {training && (
          <div className="mt-12 max-w-[46rem] bg-background md:mx-auto md:mt-16 md:text-center">
            <h3 className="text-2xl">{training.title}</h3>
            <p className="mt-2 text-muted-foreground">{training.topics.join(", ")}.</p>
          </div>
        )}
      </div>
    </section>
  )
}
