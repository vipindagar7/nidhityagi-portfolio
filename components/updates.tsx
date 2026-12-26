"use client"

import { useRef } from "react"
import { motion } from "motion/react"

import type { Note } from "@/content/site"
import { cn } from "@/lib/utils"

export type RenderedNote = Note & { bodyHtml?: string }

const COLOUR = { yellow: "[--note:#ffd93b]", pink: "[--note:#ffb3cb]", blue: "[--note:#a9d5f7]" }
const TILT = [-2.5, 3, -1.5, 2, -3, 1.5]

const monthYear = (date: string) =>
  new Date(`${date.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })

/** Sticky notes that can be picked up and moved around. Dated notes come first, newest first. */
export function Notes({ notes, photo, name }: { notes: RenderedNote[]; photo?: string; name: string }) {
  const board = useRef<HTMLDivElement>(null)
  const sorted = [...notes].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))

  return (
    <section id="notes" aria-labelledby="notes-title" className="overflow-hidden bg-pale">
      <div ref={board} className="shell py-20 md:py-28">
        <h2 id="notes-title" className="section-title">
          Stuck to my desk
        </h2>
        <p className="mt-4">Move them around if you like.</p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 md:mt-14 lg:grid-cols-4 lg:gap-8">
          {photo && (
            <Piece board={board} tilt={2.5}>
              <figure className="bg-white p-3 pb-4 text-[#1d2a80] shadow-[0_1px_2px_rgb(22_32_92/0.3),0_18px_22px_-14px_rgb(22_32_92/0.5)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt={name} draggable={false} className="aspect-[4/5] w-full object-cover" />
                <figcaption className="mt-3 text-center font-hand text-xl">{name}</figcaption>
              </figure>
            </Piece>
          )}
          {sorted.map((n, i) => (
            <Piece key={n.title} board={board} tilt={TILT[i % TILT.length]} low={i % 2 === 1}>
              <article
                className={cn(
                  "sticky-note relative isolate flex min-h-44 lg:min-h-60 flex-col px-6 pt-7 pb-8 font-hand text-[#1d2a80]",
                  COLOUR[n.colour],
                )}
              >
                <h3 className="font-hand text-[1.625rem] leading-[1.2] font-bold">{n.title}</h3>
                {n.bodyHtml && (
                  <p className="mt-3 text-lg leading-snug" dangerouslySetInnerHTML={{ __html: n.bodyHtml }} />
                )}
                {n.date && (
                  <time dateTime={n.date} className="mt-auto pt-4 text-lg">
                    {monthYear(n.date)}
                  </time>
                )}
              </article>
            </Piece>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Piece({
  board,
  tilt,
  low,
  children,
}: {
  board: React.RefObject<HTMLDivElement | null>
  tilt: number
  low?: boolean
  children: React.ReactNode
}) {
  return (
    <motion.li
      drag
      dragConstraints={board}
      dragElastic={0.12}
      dragMomentum={false}
      initial={false}
      style={{ rotate: tilt }}
      whileHover={{ rotate: tilt * 0.4 }}
      whileDrag={{ scale: 1.06, rotate: 0, zIndex: 20, filter: "drop-shadow(0 22px 18px rgb(22 32 92 / 0.32))" }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
      className={cn("relative cursor-grab touch-pan-y active:cursor-grabbing", low && "lg:mt-10")}
    >
      {children}
    </motion.li>
  )
}
