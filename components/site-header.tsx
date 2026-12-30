"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Menu, X } from "lucide-react"
import { PROFILE } from "../data/cv"
import { goTo } from "../lib/shot"
import { LiquidGlass } from "./liquid-glass"

const NAV = [
  { href: "/#live", label: "Live" },
  { href: "/#ai", label: "AI" },
  { href: "/#projects", label: "Projects" },
  { href: "/#case-studies", label: "Case studies" },
  { href: "/#experience", label: "Experience" },
  { href: "/#skills", label: "Skills" },
  { href: "/#contact", label: "Contact" },
]

const idOf = (href: string) => href.split("#")[1]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState("")

  // Which section sits in the middle of the screen (home page only).
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(idOf(n.href))).filter(Boolean) as HTMLElement[]
    if (els.length === 0) return
    const obs = new IntersectionObserver(
      (entries) =>
        [...entries].sort((a, b) => Number(a.isIntersecting) - Number(b.isIntersecting)).forEach((e) => {
          const id = e.target.id
          setActive((now) => (e.isIntersecting ? id : now === id ? "" : now))
        }),
      { rootMargin: "-45% 0px -50% 0px" },
    )
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  function go(e: React.MouseEvent, href: string) {
    setOpen(false)
    const id = idOf(href)
    if (!document.getElementById(id)) return
    e.preventDefault()
    goTo(id)
    history.replaceState(null, "", "#" + id)
  }

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 md:top-5">
      <a href="#main" className="skip-link">Skip to content</a>
      <LiquidGlass radius={28} className="mx-auto max-w-4xl">
        <div className="flex h-14 items-center justify-between gap-4 pl-3 pr-2.5">
          <a href="/" className="logo flex items-center gap-2.5 whitespace-nowrap text-[15px] font-semibold tracking-tight">
            <img src="/favicon.svg" width={30} height={30} alt="" className="h-[30px] w-[30px]" />
            Bigya Tuladhar
          </a>

          <nav aria-label="Main" className="hidden items-center md:flex">
            {NAV.map((l) => {
              const on = active === idOf(l.href)
              return (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={(e) => go(e, l.href)}
                  aria-current={on ? "location" : undefined}
                  className={`relative rounded-full px-3 py-2 text-sm transition-colors ${
                    on ? "text-foreground" : "text-foreground/75 hover:text-foreground"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="nav-thumb"
                      className="glass-thumb absolute inset-0 rounded-full"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </a>
              )
            })}
          </nav>

          <div className="flex items-center gap-1">
            <a href={PROFILE.resumeUrl} className="btn btn-brand !min-h-9 !px-4 text-sm">CV</a>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid h-11 w-11 place-items-center rounded-full md:hidden"
            >
              {open ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-menu" aria-label="Main" className="mx-2 mb-2 rounded-[20px] bg-popover/85 p-2 md:hidden">
            {NAV.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => go(e, l.href)}
                className="block rounded-2xl px-3 py-3 text-lg font-medium active:bg-foreground/5"
              >
                {l.label}
              </a>
            ))}
          </nav>
        )}
      </LiquidGlass>
    </header>
  )
}
