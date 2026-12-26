"use client"

import { useEffect, useState } from "react"
import { Menu } from "lucide-react"
import { useTheme } from "next-themes"

import { AnimatedThemeToggler } from "@/components/magicui/animated-theme-toggler"
import { ScrollProgress } from "@/components/magicui/scroll-progress"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { papers, site } from "@/content/site"
import { cn } from "@/lib/utils"

const NAV = [
  { href: "#teaching", label: "Teaching" },
  { href: "#puzzle", label: "Puzzle" },
  ...(papers.length ? [{ href: "#papers", label: "Papers" }] : []),
  { href: "#journey", label: "Journey" },
  { href: "#notes", label: "Notes" },
  { href: "#contact", label: "Contact" },
]

export function SiteHeader() {
  const [over, setOver] = useState<"hero" | "hero-leaving" | "page">("hero")
  const [active, setActive] = useState("")
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
    const onScroll = () => {
      const heroEnd = document.getElementById("top")?.getBoundingClientRect().bottom ?? 0
      setOver(heroEnd <= 64 ? "page" : heroEnd < window.innerHeight - 1 ? "hero-leaving" : "hero")
      const line = window.innerHeight * 0.35
      const current = NAV.filter(({ href }) => {
        const el = document.querySelector(href)
        return el && el.getBoundingClientRect().top <= line
      }).pop()
      setActive(current?.href ?? "")
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <>
      <ScrollProgress className="z-[60] h-[3px] bg-pen bg-none" />
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
          over === "hero-leaving" && "bg-background",
          over === "page" && "bg-background/95 backdrop-blur-md",
        )}
      >
        <div className="shell flex h-16 items-center justify-between gap-6">
          <a href="#top" className="rounded-sm font-serif text-xl">
            {site.name}
          </a>
          <div className="flex items-center gap-1">
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex">
                {NAV.map(({ href, label }) => (
                  <li key={href}>
                    <a
                      href={href}
                      aria-current={active === href ? "true" : undefined}
                      className={cn(
                        "relative block rounded-md px-3 py-2 text-[0.9375rem] font-medium",
                        "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-pen after:transition-transform hover:after:scale-x-100",
                        active === href && "after:scale-x-100",
                      )}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <AnimatedThemeToggler
              theme={mounted && resolvedTheme === "dark" ? "dark" : "light"}
              onThemeChange={setTheme}
              duration={550}
              className="grid size-11 place-items-center rounded-md outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring [&_svg]:size-5"
            />
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11 hover:bg-foreground/10 lg:hidden" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[min(20rem,85vw)] border-0 px-6 pt-16" aria-describedby={undefined}>
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <ul>
                  {NAV.map(({ href, label }) => (
                    <li key={href}>
                      <SheetClose asChild>
                        <a href={href} className="block border-b py-3.5 font-serif text-2xl">
                          {label}
                        </a>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  )
}
