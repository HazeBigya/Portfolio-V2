"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"

/* Web approximation of Apple's Liquid Glass (Apple ships no web version).
 * Everywhere: a frosted, bright-edged surface from the `.glass` class.
 * Chromium only: the rim also bends what passes behind it, using a displacement
 * map drawn to the element's exact size. Other browsers ignore SVG filters in
 * backdrop-filter, so they keep the frosted version. */

const RIM = 18
const STRENGTH = 46

function drawLens(w: number, h: number, radius: number) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const image = ctx.createImageData(w, h)
  const r = Math.min(radius, w / 2, h / 2)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // vector from the nearest point of the rounded rectangle's inner core
      const cx = Math.max(r, Math.min(w - r, x + 0.5))
      const cy = Math.max(r, Math.min(h - r, y + 0.5))
      const dx = x + 0.5 - cx
      const dy = y + 0.5 - cy
      const len = Math.hypot(dx, dy) || 1
      const depth = r - len
      const t = Math.max(0, 1 - depth / Math.min(RIM, r))
      const bend = t * t
      const i = (y * w + x) * 4
      image.data[i] = 128 - (dx / len) * bend * 127
      image.data[i + 1] = 128 - (dy / len) * bend * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

export function LiquidGlass({
  children,
  className = "",
  radius = 32,
}: {
  children: ReactNode
  className?: string
  radius?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const id = "lens" + useId().replace(/:/g, "")
  const [lens, setLens] = useState<{ w: number; h: number; map: string } | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !("userAgentData" in navigator)) return
    if (matchMedia("(prefers-reduced-transparency: reduce)").matches) return
    let timer = 0
    const obs = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const w = Math.round(el.offsetWidth)
        const h = Math.round(el.offsetHeight)
        if (!w || !h) return
        const map = drawLens(w, h, radius)
        if (map) setLens({ w, h, map })
      }, 80)
    })
    obs.observe(el)
    return () => {
      clearTimeout(timer)
      obs.disconnect()
    }
  }, [radius])

  return (
    <div
      ref={ref}
      className={`glass ${className}`}
      style={{
        borderRadius: radius,
        ...(lens ? { backdropFilter: `blur(5px) url(#${id}) saturate(1.6)` } : null),
      }}
    >
      {lens && (
        <svg aria-hidden="true" className="absolute h-0 w-0">
          <filter
            id={id}
            x="0"
            y="0"
            width={lens.w}
            height={lens.h}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={lens.map} x="0" y="0" width={lens.w} height={lens.h} result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={STRENGTH} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
