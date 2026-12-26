"use client"

import { useMemo, useRef, useState } from "react"
import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { PRICE, best, cornersOf, type Limits } from "@/lib/linear-programme"

/* Drawing scale: 5 units per plate or cup. */
const K = 5
const OX = 62
const OY = 560
const X = (x: number) => OX + x * K
const Y = (y: number) => OY - y * K
const START: Limits = { stove: 100, helper: 80, fryer: 40 }
const RANGE = { stove: [60, 140], helper: [50, 95], fryer: [20, 60] } as const
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`

/** The two ends of the line a·x + b·y = c inside the drawing. */
function span(a: number, b: number, c: number): [number, number, number, number] {
  if (b === 0) return [c / a, -2, c / a, 104]
  const yAt = (x: number) => (c - a * x) / b
  const x0 = Math.max(-2, (c - b * 104) / a)
  const x1 = Math.min(106, (c + b * 2) / a)
  return [x0, yAt(x0), x1, yAt(x1)]
}

export function LpLab() {
  const [limits, setLimits] = useState<Limits>(START)
  const [profit, setProfit] = useState(900)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<null | keyof Limits | "ruler">(null)
  const grab = useRef(0)
  const still = useReducedMotion() ?? false

  const corners = useMemo(() => cornersOf(limits), [limits])
  const top = useMemo(() => best(corners), [corners])
  const atBest = Math.abs(profit - top.profit) < 1
  const beyond = profit > top.profit + 1

  const toPlan = (e: React.PointerEvent) => {
    const box = svg.current!.getBoundingClientRect()
    const s = 640 / box.width
    return { x: ((e.clientX - box.left) * s - OX) / K, y: (OY - (e.clientY - box.top) * s) / K }
  }
  const snap5 = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(n / 5) * 5))
  const profitAt = (p: { x: number; y: number }) => PRICE.samosa * p.x + PRICE.chai * p.y

  const start = (what: keyof Limits | "ruler") => (e: React.PointerEvent) => {
    e.stopPropagation()
    svg.current?.setPointerCapture(e.pointerId)
    drag.current = what
    grab.current = what === "ruler" ? profit - profitAt(toPlan(e)) : 0
  }
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return
    const p = toPlan(e)
    if (drag.current === "ruler") {
      const next = Math.min(2700, Math.max(0, profitAt(p) + grab.current))
      // the ruler catches lightly on the best corner
      setProfit(Math.abs(next - top.profit) < 45 ? top.profit : Math.round(next / 10) * 10)
    } else if (drag.current === "stove") setLimits((l) => ({ ...l, stove: snap5(2 * p.x + p.y, RANGE.stove) }))
    else if (drag.current === "helper") setLimits((l) => ({ ...l, helper: snap5(p.x + p.y, RANGE.helper) }))
    else setLimits((l) => ({ ...l, fryer: snap5(p.x, RANGE.fryer) }))
  }
  const end = () => (drag.current = null)

  const solve = () => {
    if (still) return setProfit(top.profit)
    animate(profit, top.profit, { duration: 1.1, ease: [0.3, 0, 0.2, 1], onUpdate: (v) => setProfit(v), onComplete: () => setProfit(top.profit) })
  }

  const edges = [
    { id: "stove" as const, label: "stove", line: span(2, 1, limits.stove), at: limits.stove > 112 ? [(limits.stove - 90) / 2, 90] : [8, limits.stove - 16] },
    { id: "helper" as const, label: "helper", line: span(1, 1, limits.helper), at: [limits.helper - 9, 9] },
    { id: "fryer" as const, label: "fryer", line: span(1, 0, limits.fryer), at: [limits.fryer, 96] },
  ]

  // ruler: its lower edge lies on 30x + 20y = profit
  const angle = (Math.atan2(PRICE.samosa, PRICE.chai) * 180) / Math.PI
  const n2 = PRICE.samosa ** 2 + PRICE.chai ** 2
  const foot = { x: (profit * PRICE.samosa) / n2, y: (profit * PRICE.chai) / n2 }

  const say = beyond
    ? `${rupees(profit)} is out of reach. The ruler has left the shaded area, so no plan here earns that much.`
    : atBest
      ? top.ties
        ? `${rupees(profit)} is the most the canteen can earn, and every plan along that edge reaches it.`
        : `The ruler is touching one last corner: ${top.x} plates of samosa and ${top.y} cups of chai earn ${rupees(profit)}. That is the best plan.`
      : `Every plan along the ruler earns ${rupees(profit)}. It still crosses the shaded area, so there is a better one. Keep sliding.`

  return (
    <section id="puzzle" aria-labelledby="puzzle-title" className="paper relative overflow-hidden bg-sun text-foreground">
      <div className="shell grid gap-x-14 gap-y-8 py-20 md:py-28 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="relative z-10 lg:col-start-2 lg:row-start-1">
          <h2 id="puzzle-title" className="section-title">
            Help the canteen earn the most
          </h2>
          <p className="mt-5 max-w-[34rem]">
            A plate of samosa earns ₹{PRICE.samosa} and a cup of chai ₹{PRICE.chai}. The shaded area holds every plan the
            kitchen can manage. Slide the ruler away from zero until it is about to leave.
          </p>
        </div>

        <div className="mx-auto w-full max-w-[40rem] pb-12 lg:col-start-1 lg:pb-0 lg:row-span-2 lg:row-start-1 lg:self-center">
          <p className="mb-8 text-base">Drag the ruler. Drag the white circles to change the limits.</p>
          <div className="relative">
          <div className="absolute inset-0 rotate-[-1.2deg] bg-white shadow-[0_1px_2px_rgb(90_65_0/0.35),0_26px_34px_-20px_rgb(90_65_0/0.6)]" />
          <Tape className="-top-5 left-8 -rotate-6" />
          <Tape className="-top-5 right-8 rotate-6" />
          <svg
            ref={svg}
            viewBox="0 0 640 600"
            className="relative block w-full touch-pan-y overflow-visible select-none"
            role="img"
            aria-label={`Graph of plates of samosa against cups of chai. The best plan is ${top.x} plates and ${top.y} cups, earning ${rupees(top.profit)}.`}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <defs>
              <pattern id="lp-grid" width="25" height="25" patternUnits="userSpaceOnUse" x={OX} y={OY}>
                <path d="M25 0H0V25" fill="none" stroke="#cfe0ee" strokeWidth="1.2" />
              </pattern>
              <pattern id="lp-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
                <path d="M0 0V9" stroke="#1d2f8f" strokeWidth="1.5" opacity="0.38" />
              </pattern>
              <linearGradient id="lp-wood" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d79f58" />
                <stop offset="0.5" stopColor="#e9bd7d" />
                <stop offset="0.86" stopColor="#f3d29b" />
                <stop offset="1" stopColor="#c98d45" />
              </linearGradient>
              <filter id="lp-grain" x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="3" seed="4" />
                <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.24  0 0 0 0 0.05  0 0 0 0.9 -0.32" />
                <feComposite in2="SourceGraphic" operator="in" />
              </filter>
              <filter id="lp-shadow" x="-10%" y="-60%" width="120%" height="260%">
                <feDropShadow dx="3" dy="7" stdDeviation="5" floodColor="#1a2250" floodOpacity="0.4" />
              </filter>
            </defs>

            <g transform="rotate(-1.2 320 300)">
              <rect x="20" y="16" width="600" height="568" fill="url(#lp-grid)" />
              <polygon points={corners.map((c) => `${X(c.x)},${Y(c.y)}`).join(" ")} fill="#ffd93b" fillOpacity="0.4" />
              <polygon points={corners.map((c) => `${X(c.x)},${Y(c.y)}`).join(" ")} fill="url(#lp-hatch)" />
              <g stroke="#1d2a80" strokeWidth="2.5" strokeLinecap="round">
                <path d={`M${OX - 14} ${OY}H610M${OX} ${OY + 14}V30`} />
              </g>
              <g className="fill-[#1d2a80] font-hand text-[19px]" textAnchor="middle">
                {[20, 40, 60, 80, 100].map((v) => (
                  <text key={v} x={X(v)} y={OY + 25}>
                    {v}
                  </text>
                ))}
                {[20, 40, 60, 80, 100].map((v) => (
                  <text key={v} x={OX - 20} y={Y(v) + 6}>
                    {v}
                  </text>
                ))}
                <text x="548" y={OY - 12} className="text-[21px]">
                  plates
                </text>
                <text x={OX + 36} y="44" className="text-[21px]">
                  cups
                </text>
              </g>

              {edges.map(({ id, line: [x0, y0, x1, y1] }) => (
                <path key={id} d={`M${X(x0)} ${Y(y0)}L${X(x1)} ${Y(y1)}`} stroke="#1d2a80" strokeWidth="3" strokeLinecap="round" fill="none" />
              ))}
              {corners.map((c) => (
                <circle key={`${c.x}-${c.y}`} cx={X(c.x)} cy={Y(c.y)} r="5" fill="#1d2a80" />
              ))}

              <g>
                <g
                  transform={`translate(${X(foot.x)} ${Y(foot.y)}) rotate(${angle})`}
                  onPointerDown={start("ruler")}
                  className="cursor-grab touch-none active:cursor-grabbing"
                >
                  <g filter="url(#lp-shadow)">
                    <rect x="-330" y="-54" width="660" height="54" rx="3" fill="url(#lp-wood)" />
                  </g>
                  <rect x="-330" y="-54" width="660" height="54" rx="3" fill="#000" filter="url(#lp-grain)" />
                  <path d="M-330 -13H330" stroke="#fff3d6" strokeWidth="1" opacity="0.55" />
                  <path
                    d={Array.from({ length: 129 }, (_, i) => `M${-320 + i * 5} 0v${i % 10 === 0 ? -17 : i % 5 === 0 ? -13 : -8}`).join("")}
                    stroke="#4a2b0c"
                    strokeWidth="1.1"
                  />
                  <g className="fill-[#4a2b0c] font-sans text-[13px]" textAnchor="middle">
                    {Array.from({ length: 13 }, (_, i) => (
                      <text key={i} x={-320 + i * 50} y="-22">
                        {i}
                      </text>
                    ))}
                  </g>
                  <circle cx="312" cy="-36" r="7" fill="#fff" stroke="#8a5a26" strokeWidth="1.5" />
                </g>
              </g>

              {edges.map(({ id, label, at }) => (
                <g key={id} transform={`translate(${X(at[0])} ${Y(at[1])})`} onPointerDown={start(id)} className="cursor-move touch-none">
                  <circle r="24" fill="transparent" />
                  <circle r="9.5" fill="#fff" stroke="#1d2a80" strokeWidth="3.5" />
                  <text x="17" y="-8" className="fill-[#1d2a80] font-hand text-[21px] font-bold" stroke="#fff" strokeWidth="5" paintOrder="stroke">
                    {label}
                  </text>
                </g>
              ))}

              <AnimatePresence>
                {atBest && !top.ties && (
                  <motion.path
                    key={`${top.x}-${top.y}`}
                    d={`M${X(top.x) + 19} ${Y(top.y) - 5}c-3 -17 -33 -19 -38 -1c-5 17 13 29 27 22c13 -7 16 -25 3 -35`}
                    fill="none"
                    stroke="#d92560"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    initial={{ pathLength: still ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                  />
                )}
              </AnimatePresence>
            </g>
          </svg>
          </div>
        </div>

        <div className="relative z-10 lg:col-start-2 lg:row-start-2">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <span>Profit along the ruler</span>
              <output className="font-serif text-4xl">{rupees(profit)}</output>
            </div>
            <Slider
              className="mt-3 [&_[data-slot=slider-range]]:bg-pen [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-pen [&_[data-slot=slider-track]]:h-2 [&_[data-slot=slider-track]]:bg-foreground/25"
              min={0}
              max={2700}
              step={50}
              value={[profit]}
              onValueChange={([v]) => setProfit(v)}
              aria-label="Profit along the ruler"
              aria-valuetext={rupees(profit)}
            />
          </div>

          <p className="mt-6 min-h-[6.5rem] max-w-[34rem] text-xl leading-snug" aria-live="polite">
            {say}
          </p>

          <div className="mt-3 flex flex-wrap gap-3">
            <Button size="lg" className="h-12 px-6 text-base" onClick={solve} disabled={atBest}>
              Slide it to the best corner
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 border-foreground/50 bg-transparent px-6 text-base shadow-none hover:bg-white/40 dark:border-foreground/50 dark:bg-transparent dark:hover:bg-white/40"
              onClick={() => {
                setLimits(START)
                setProfit(900)
              }}
            >
              Start again
            </Button>
          </div>

          <fieldset className="mt-8 grid gap-4 border-t border-foreground/25 pt-6">
            <legend className="sr-only">Kitchen limits</legend>
            <Limit name="Stove minutes" note="2 a plate, 1 a cup" value={limits.stove} range={RANGE.stove} onChange={(stove) => setLimits((l) => ({ ...l, stove }))} />
            <Limit name="Helper minutes" note="1 a plate, 1 a cup" value={limits.helper} range={RANGE.helper} onChange={(helper) => setLimits((l) => ({ ...l, helper }))} />
            <Limit name="Plates the fryer can make" value={limits.fryer} range={RANGE.fryer} onChange={(fryer) => setLimits((l) => ({ ...l, fryer }))} />
          </fieldset>
        </div>
      </div>
    </section>
  )
}

function Limit({
  name,
  note,
  value,
  range,
  onChange,
}: {
  name: string
  note?: string
  value: number
  range: readonly [number, number]
  onChange: (n: number) => void
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-4 text-base leading-tight">
      <span>
        {name}
        {note && <span className="block text-[0.9375rem] text-foreground/80">{note}</span>}
      </span>
      <Slider
        min={range[0]}
        max={range[1]}
        step={5}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        aria-label={name}
        className="[&_[data-slot=slider-track]]:bg-foreground/25"
      />
      <output className="text-right tabular-nums">{value}</output>
    </div>
  )
}

function Tape({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute z-10 h-8 w-24 bg-white/45 shadow-[0_1px_2px_rgb(90_65_0/0.25)] ${className}`}
    />
  )
}
