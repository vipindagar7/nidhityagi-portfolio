"use client"

import { useMemo, useState } from "react"
import { Check, Copy, ExternalLink, Search } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Paper } from "@/content/site"
import { cn } from "@/lib/utils"

export type RenderedPaper = Paper & { titleHtml: string; abstractHtml: string }

function toBibtex(p: Paper) {
  const thesis = /thesis/i.test(p.venue)
  const key = `${p.authors[0].split(" ").pop()?.toLowerCase()}${p.year}${p.id.split("-")[0]}`
  const url = p.links?.[0]?.href
  const lines = [
    `  author = {${p.authors.join(" and ")}}`,
    `  title  = {${p.title}}`,
    `  year   = {${p.year}}`,
    `  note   = {${p.venue}}`,
    ...(url ? [`  url    = {${url}}`] : []),
  ]
  return `@${thesis ? "mastersthesis" : "misc"}{${key},\n${lines.join(",\n")}\n}`
}

export function Papers({ papers, me }: { papers: RenderedPaper[]; me: string }) {
  const [query, setQuery] = useState("")
  const [topic, setTopic] = useState<string | null>(null)
  const topics = useMemo(() => [...new Set(papers.flatMap((p) => p.topics))], [papers])

  const shown = papers.filter((p) => {
    const haystack = [p.title, p.abstract, p.venue, p.year, ...p.authors, ...p.topics].join(" ").toLowerCase()
    return (!topic || p.topics.includes(topic)) && haystack.includes(query.trim().toLowerCase())
  })

  return (
    <section id="papers" aria-labelledby="papers-title" className="bg-background">
      <div className="shell py-20 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <h2 id="papers-title" className="section-title">
            Papers
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="paper-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles and abstracts"
              aria-label="Search papers"
              className="h-11 pl-9 text-base md:text-base"
            />
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
          {[null, ...topics].map((t) => (
            <button
              key={t ?? "all"}
              type="button"
              aria-pressed={topic === t}
              onClick={() => setTopic(t)}
              className={cn(
                "h-11 rounded-full px-4 text-[0.9375rem] font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                topic === t ? "bg-foreground text-background" : "bg-pale hover:bg-muted",
              )}
            >
              {t ?? "All topics"}
            </button>
          ))}
        </div>

        <Accordion type="single" collapsible defaultValue={papers[0]?.id} className="mt-8 border-t">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((p) => (
              <motion.div
                key={p.id}
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <AccordionItem value={p.id} className="border-b last:border-b">
                  <AccordionTrigger className="group items-baseline gap-5 py-6 text-base hover:no-underline md:py-7 [&>svg]:size-5">
                    <span className="grid flex-1 gap-x-8 gap-y-1.5 md:grid-cols-[5rem_minmax(0,1fr)]">
                      <span className="font-serif text-lg text-muted-foreground tabular-nums">{p.year}</span>
                      <span>
                        <span
                          className="block font-serif text-[1.375rem] leading-snug decoration-pen decoration-2 underline-offset-4 group-hover:underline md:text-[1.75rem]"
                          dangerouslySetInnerHTML={{ __html: p.titleHtml }}
                        />
                        <span className="mt-1.5 block font-sans font-normal text-muted-foreground">
                          {p.authors.map((a, i) => (
                            <span key={a}>
                              {i > 0 && ", "}
                              <span className={cn(a === me && "text-foreground")}>{a}</span>
                            </span>
                          ))}
                          . {p.venue}.
                        </span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-8 text-[1.0625rem] leading-relaxed md:pl-[7rem]">
                    <p className="max-w-[42rem]" dangerouslySetInnerHTML={{ __html: p.abstractHtml }} />
                    <div className="mt-5 flex flex-wrap gap-2">
                      {p.links?.map((l) => (
                        <Button key={l.href} asChild variant="outline" className="h-11">
                          <a href={l.href} target="_blank" rel="noreferrer">
                            <ExternalLink /> {l.label}
                          </a>
                        </Button>
                      ))}
                      <CopyBibtex text={toBibtex(p)} />
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </AnimatePresence>
        </Accordion>

        {shown.length === 0 && (
          <p className="py-10" role="status">
            No papers match.{" "}
            <button
              type="button"
              className="font-medium underline decoration-pen decoration-2 underline-offset-4"
              onClick={() => {
                setQuery("")
                setTopic(null)
              }}
            >
              Show all papers
            </button>
          </p>
        )}
      </div>
    </section>
  )
}

function CopyBibtex({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState("copied")
    } catch {
      setState("failed")
    }
    setTimeout(() => setState("idle"), 2200)
  }
  return (
    <Button variant="outline" className="h-11 min-w-[9.5rem]" onClick={copy}>
      {state === "copied" ? <Check /> : <Copy />}
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy blocked" : "Copy BibTeX"}
      </span>
    </Button>
  )
}
