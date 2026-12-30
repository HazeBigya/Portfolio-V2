/* How pinned sections ("shots") share the scroll. A shot marked data-cut lies
 * over the end of the one before it, so the two can dissolve into each other
 * while both stand still. No three.js in here: the page needs it first. */

/** Length of a dissolve, in screens. Same number as --cut in app.css. */
export const CUT = 0.7

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (x: number) => {
  const k = clamp(x)
  return k * k * (3 - 2 * k)
}

/** How far a pinned section has been scrolled through, 0 to 1, dissolves left out. */
export function progress(root: HTMLElement) {
  const b = root.getBoundingClientRect()
  const lead = root.hasAttribute("data-cut") ? CUT * 0.75 * innerHeight : 0
  const tail = root.hasAttribute("data-hold") ? CUT * innerHeight : 0
  return clamp((-b.top - lead) / Math.max(1, b.height - innerHeight - lead - tail))
}

type Scroller = { scrollTo: (y: number) => void }
let scroller: Scroller | null = null
export const setScroller = (s: Scroller | null) => (scroller = s)

/** Go to a section, past its dissolve, so it is fully there on arrival. */
export function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return false
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const y = el.getBoundingClientRect().top + scrollY + (el.hasAttribute("data-cut") && !still ? CUT * innerHeight + 2 : 0)
  if (scroller && !still) scroller.scrollTo(y)
  else scrollTo({ top: y })
  return true
}
