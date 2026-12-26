"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { site } from "@/content/site"

const LINE = 40
const FIELD =
  "rounded-none border-0 bg-transparent px-0 font-hand text-xl! shadow-none dark:bg-transparent focus-visible:ring-0 focus-visible:outline-none"

export function Contact() {
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState("")
  const links = site.links.filter((l) => l.href)

  // Step 2 replaces this with a server route that emails her directly.
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!site.email) {
      setStatus("This form is not connected yet, so nothing was sent.")
      return
    }
    const data = new FormData(e.currentTarget)
    const subject = encodeURIComponent(`Message from ${data.get("name")}`)
    const body = encodeURIComponent(`${data.get("message")}\n\nReply to: ${data.get("reply")}`)
    window.location.href = `mailto:${site.email}?subject=${subject}&body=${body}`
  }

  return (
    <footer id="contact" className="bg-cover text-white">
      <div className="shell grid gap-12 pt-20 pb-16 md:pt-28 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
        <div>
          <h2 className="section-title">Write to me</h2>
          <p className="mt-5 max-w-[28rem] text-xl leading-relaxed">
            Stuck on a problem, or want to talk about teaching? Leave a note on the page.
          </p>
          {site.email && (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <a href={`mailto:${site.email}`} className="text-xl break-all underline decoration-sun decoration-2 underline-offset-[6px]">
                {site.email}
              </a>
              <Button
                variant="ghost"
                size="icon"
                className="size-11 hover:bg-white/15 hover:text-white"
                aria-label={copied ? "Email address copied" : "Copy email address"}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(site.email)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  } catch {
                    // the address is on screen, so it can still be selected by hand
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
              </Button>
            </div>
          )}
          {links.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              {links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="me noreferrer"
                    className="inline-block py-2 font-medium underline decoration-sun decoration-2 underline-offset-4"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* a sheet of ruled paper with a margin line; every field sits on the rules */}
        <form
          onSubmit={send}
          className="paper relative bg-white pt-10 pr-6 pb-8 pl-14 text-foreground shadow-[0_2px_3px_rgb(5_10_50/0.4),0_30px_40px_-20px_rgb(5_10_50/0.8)] sm:pr-10 sm:pl-20 lg:rotate-1"
          style={{
            backgroundImage: `linear-gradient(90deg, transparent 0 2.6rem, #f3a3bb 2.6rem calc(2.6rem + 2px), transparent 0), repeating-linear-gradient(transparent 0 ${LINE - 1}px, #c5d8ea ${LINE - 1}px ${LINE}px)`,
          }}
        >
          {[
            { id: "name", label: "Your name", type: "text", auto: "name" },
            { id: "reply", label: "Your email", type: "email", auto: "email" },
          ].map((f) => (
            <div key={f.id} className="flex h-10 items-end gap-3 focus-within:bg-sun/35">
              <Label htmlFor={`contact-${f.id}`} className="shrink-0 pb-1 text-base">
                {f.label}
              </Label>
              <Input id={`contact-${f.id}`} name={f.id} type={f.type} required autoComplete={f.auto} className={`h-10 pt-2 pb-0 ${FIELD}`} />
            </div>
          ))}
          <div className="mt-10">
            <Label htmlFor="contact-message" className="h-10 items-end pb-1 text-base">
              Your message
            </Label>
            <Textarea
              id="contact-message"
              name="message"
              required
              className={`block min-h-0 resize-none py-0 focus-visible:bg-sun/35 ${FIELD}`}
              style={{ height: LINE * 5, lineHeight: `${LINE}px`, fieldSizing: "fixed", paddingTop: 9 } as React.CSSProperties}
            />
          </div>
          <div className="flex min-h-20 flex-wrap items-center gap-x-5 gap-y-2 pt-6">
            <Button type="submit" size="lg" className="h-12 px-7 text-base">
              Send note
            </Button>
            <p aria-live="polite" className="max-w-[18rem] bg-white text-base leading-snug">
              {status}
            </p>
          </div>
        </form>
      </div>
      <p className="shell pb-8 text-base">
        © {new Date().getFullYear()} {site.name}
      </p>
    </footer>
  )
}
