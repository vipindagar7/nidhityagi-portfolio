"use client"

import { useEffect, useRef, useState } from "react"
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Programme } from "@/content/site"
import { cn } from "@/lib/utils"

export type RenderedProgramme = Programme & { equationHtml: string }

const TAB_COLOURS = [
  "[--tab:#ffd93b] [--tab-ink:#1d2a80]",
  "[--tab:#ff9fbd] [--tab-ink:#4d0b26]",
  "[--tab:#8fc7f2] [--tab-ink:#0d2a5c]",
  "[--tab:#ffffff] [--tab-ink:#1d2a80]",
]

/**
 * A spiral notebook with one spread per programme. Choosing a tab turns the
 * real page: sideways on wide screens, over the top on phones.
 */
export function Teaching({ programmes }: { programmes: RenderedProgramme[] }) {
  const [active, setActive] = useState(0)
  const [flip, setFlip] = useState<{ from: number; to: number } | null>(null)
  const [wide, setWide] = useState(true)
  const turn = useMotionValue(0)
  const running = useRef<{ stop: () => void } | null>(null)
  const still = useReducedMotion() ?? false

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 48rem)")
    const sync = () => setWide(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  const goTo = (id: string) => {
    const to = programmes.findIndex((p) => p.id === id)
    if (to < 0 || to === active) return
    running.current?.stop()
    if (still) {
      setFlip(null)
      setActive(to)
      return
    }
    const forward = to > active
    setFlip({ from: active, to })
    setActive(to)
    turn.set(forward ? 0 : 180)
    running.current = animate(turn, forward ? 180 : 0, {
      duration: 0.95,
      ease: [0.45, 0.05, 0.25, 1],
      onComplete: () => setFlip(null),
    })
  }

  const rotateY = useTransform(turn, (v) => (wide ? -v : 0))
  const rotateX = useTransform(turn, (v) => (wide ? 0 : v))
  // the turning page darkens as it stands up, and shades the page beneath it
  const shade = useTransform(turn, [0, 90, 180], [0, 0.3, 0])
  const under = useTransform(turn, [0, 90, 180], [0.22, 0.1, 0.22])

  const low = flip ? Math.min(flip.from, flip.to) : active
  const high = flip ? Math.max(flip.from, flip.to) : active

  return (
    <section id="teaching" aria-labelledby="teaching-title" className="overflow-hidden bg-pale">
      <div className="shell py-20 md:py-28">
        <h2 id="teaching-title" className="section-title">
          What I teach
        </h2>
        <p className="mt-4 max-w-[34rem]">Pick a tab to turn to that class.</p>

        <Tabs
          value={programmes[active].id}
          onValueChange={goTo}
          className="paper mx-auto mt-10 max-w-[66rem] gap-0 text-foreground md:mt-14"
        >
          <div className="relative md:pr-14">
            <TabsList
              aria-label="Programmes"
              className="relative z-0 flex h-auto! w-full items-end justify-start gap-1.5 rounded-none bg-transparent p-0 pl-4 md:absolute md:top-10 md:right-0 md:z-0 md:w-auto md:flex-col md:items-start md:pl-0"
            >
              {programmes.map((p, i) => (
                <TabsTrigger
                  key={p.id}
                  value={p.id}
                  className={cn(
                    TAB_COLOURS[i % TAB_COLOURS.length],
                    "h-11 flex-none rounded-t-md rounded-b-none border-0 bg-(--tab)! px-3 font-sans text-[0.9375rem] font-medium text-(--tab-ink)! shadow-[0_0_3px_rgb(20_30_90/0.25)]! transition-transform",
                    "translate-y-1.5 data-[state=active]:translate-y-0",
                    "md:h-auto md:min-h-28 md:w-11 md:rounded-l-none md:rounded-r-md md:px-0 md:py-4 md:[writing-mode:vertical-rl]",
                    "md:translate-x-[-0.5rem] md:translate-y-0 md:data-[state=active]:translate-x-0",
                  )}
                >
                  {p.name}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={programmes[active].id} className="relative z-10 rounded-md">
              {/* cover showing around the pages */}
              <div className="absolute -inset-1.5 rounded-lg bg-[#1d2f8f] shadow-[0_2px_3px_rgb(16_24_74/0.4),0_28px_40px_-18px_rgb(16_24_74/0.55)] md:-inset-2.5" />
              {/* the stack of pages underneath */}
              <div className="absolute -inset-x-1 -inset-y-0.5 rounded-sm bg-[repeating-linear-gradient(90deg,#fff_0_1px,#d5dfeb_1px_2px)] md:-inset-x-1.5" />

              <div className="relative grid grid-cols-[minmax(0,1fr)] [perspective:2200px] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <Half className="z-0">
                  <LeftPage programme={programmes[low]} index={low} />
                  {flip && <motion.div style={{ opacity: under }} className="absolute inset-0 bg-[#101a55]" />}
                </Half>
                <Half className="z-0">
                  <RightPage programme={programmes[high]} />
                  {flip && <motion.div style={{ opacity: under }} className="absolute inset-0 bg-[#101a55]" />}
                </Half>

                {flip && (
                  <motion.div
                    aria-hidden="true"
                    style={{ rotateY, rotateX }}
                    className="absolute inset-x-0 bottom-0 z-10 h-1/2 origin-top [transform-style:preserve-3d] md:top-0 md:right-0 md:left-auto md:h-full md:w-1/2 md:origin-left"
                  >
                    <div className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] overflow-hidden bg-white [backface-visibility:hidden]">
                      <RightPage programme={programmes[low]} />
                      <motion.div style={{ opacity: shade }} className="absolute inset-0 bg-[#101a55]" />
                    </div>
                    <div className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] [transform:rotateX(180deg)] overflow-hidden bg-white [backface-visibility:hidden] md:[transform:rotateY(180deg)]">
                      <LeftPage programme={programmes[high]} index={high} />
                      <motion.div style={{ opacity: shade }} className="absolute inset-0 bg-[#101a55]" />
                    </div>
                  </motion.div>
                )}
                <Spiral />
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </section>
  )
}

function Half({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("relative grid min-h-[22rem] grid-cols-[minmax(0,1fr)] bg-white md:min-h-[30rem]", className)}>{children}</div>
}

function LeftPage({ programme, index }: { programme: Programme; index: number }) {
  return (
    <div className="graph-paper relative flex flex-col justify-between p-6 pb-10 [--cell:1.25rem]! md:p-9 md:pr-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-16 bg-linear-to-l from-[#1d2a80]/15 to-transparent md:block" />
      <h3 className="text-5xl md:text-6xl">{programme.name}</h3>
      <Sketch kind={programme.sketch} key={index} />
    </div>
  )
}

function RightPage({ programme }: { programme: RenderedProgramme }) {
  return (
    <div className="relative flex flex-col justify-between gap-7 bg-[repeating-linear-gradient(transparent_0_calc(2rem-1px),#cfe0ee_calc(2rem-1px)_2rem)] bg-[position:0_1.5rem] p-6 pt-12 md:p-9 md:pt-8 md:pl-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-16 bg-linear-to-r from-[#1d2a80]/15 to-transparent md:block" />
      <ul className="font-hand text-[1.375rem] leading-8 md:text-2xl md:leading-8">
        {programme.subjects.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="bg-white">
        <p className="font-bold">{programme.idea.title}</p>
        <div
          className="my-3 overflow-x-auto text-[0.95rem] sm:text-[1.05rem] md:text-[0.95rem] lg:text-[1.05rem] xl:text-xl"
          dangerouslySetInnerHTML={{ __html: programme.equationHtml }}
        />
        <p className="text-base leading-snug text-muted-foreground">{programme.idea.text}</p>
      </div>
    </div>
  )
}

/** Wire binding down the middle, or across it on phones. */
function Spiral() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-3 top-1/2 z-20 flex -translate-y-1/2 justify-between md:inset-x-auto md:inset-y-4 md:left-1/2 md:-translate-x-1/2 md:translate-y-0 md:flex-col"
    >
      {Array.from({ length: 15 }, (_, i) => (
        <span key={i} className="relative block h-9 w-2 md:h-2 md:w-10">
          <span className="absolute top-0 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#1b2559]/70 md:top-1/2 md:left-0 md:translate-x-0 md:-translate-y-1/2" />
          <span className="absolute bottom-0 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#1b2559]/70 md:top-1/2 md:right-0 md:bottom-auto md:left-auto md:translate-x-0 md:-translate-y-1/2" />
          <span className="absolute inset-y-0.5 left-1/2 w-[5px] -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#6f7a94,#f6f8fc_40%,#aab4c8_65%,#5d6781)] shadow-[1px_2px_2px_rgb(16_24_74/0.35)] md:inset-x-0.5 md:inset-y-auto md:top-1/2 md:left-0.5 md:h-[5px] md:w-auto md:translate-x-0 md:-translate-y-1/2 md:bg-[linear-gradient(180deg,#6f7a94,#f6f8fc_35%,#aab4c8_65%,#5d6781)]" />
        </span>
      ))}
    </div>
  )
}

/** Small pencil drawings that belong to each class. */
function Sketch({ kind }: { kind: Programme["sketch"] }) {
  const line = "stroke-[#1d2a80]"
  const pink = "stroke-[#d92560]"
  return (
    <svg viewBox="0 0 320 190" className="mt-4 w-full max-w-[23rem]" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "newton" && (
        <>
          <path d="M10 150H312" className={line} strokeWidth="2" />
          <path d="M40 172C120 168 190 120 280 10" className={line} />
          <path d="M280 10L190 150M190 150V112.5M190 112.5L137 150" className={pink} strokeDasharray="7 7" strokeWidth="2.5" />
          <circle cx="280" cy="10" r="5" className="fill-[#d92560]" />
          <circle cx="190" cy="112.5" r="5" className="fill-[#d92560]" />
          <text x="180" y="174" className="fill-[#1d2a80] font-hand text-[17px]">next guess</text>
        </>
      )}
      {kind === "parabola" && (
        <>
          <path d="M10 160H312M60 184V10" className={line} strokeWidth="2" />
          <path d="M90 14Q170 226 250 14" className={line} />
          <path d="M170 14V120" className={pink} strokeDasharray="7 7" strokeWidth="2.5" />
          <circle cx="170" cy="120" r="5" className="fill-[#d92560]" />
          <text x="184" y="140" className="fill-[#1d2a80] font-hand text-[17px]">turning point</text>
        </>
      )}
      {kind === "region" && (
        <>
          <path d="M40 184V8M26 170H312" className={line} strokeWidth="2" />
          <path d="M40 170V62L130 46L206 98L226 170Z" className={cn(line, "fill-[#ffd93b]/50")} />
          <path d="M132 17L272 171" className={pink} strokeDasharray="7 7" strokeWidth="2.5" />
          <circle cx="206" cy="98" r="6" className="fill-[#d92560]" />
          <text x="222" y="88" className="fill-[#1d2a80] font-hand text-[17px]">best</text>
        </>
      )}
      {kind === "stock" && (
        <>
          <path d="M40 184V8M26 170H312" className={line} strokeWidth="2" />
          <path d="M40 40L122 170V40L204 170V40L286 170" className={line} />
          <path d="M40 40H290" className={pink} strokeDasharray="7 7" strokeWidth="2.5" />
          <text x="222" y="30" className="fill-[#1d2a80] font-hand text-[17px]">full stock</text>
        </>
      )}
    </svg>
  )
}
