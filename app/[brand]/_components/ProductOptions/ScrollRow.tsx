'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useOptionIcons } from './useOptionIcons'
import styles from './ProductOptions.module.css'

export interface ScrollRowProps {
  /** The group label, with the arrows beside it. */
  label: ReactNode
  /** Props for the scrolling row itself — role, aria-labelledby. */
  rowProps?: React.HTMLAttributes<HTMLDivElement>
  /** Extra class for the row (per-tile slide widths). */
  rowClassName?: string
  /** The label under the row, on its own (no arrows) — the selected value named below it */
  labelBelow?: boolean
  /** Keep this child in the middle of the row: scrolled there on each change, either end able to reach it */
  centerIndex?: number
  children: ReactNode
}

/**
 * One horizontal row that scrolls with CSS scroll-snap (swipe on touch).
 * ← → arrows appear only when the row overflows, and disable at either end.
 */
export function ScrollRow({ label, rowProps, rowClassName, labelBelow = false, centerIndex, children }: ScrollRowProps) {
  const { ArrowIcon } = useOptionIcons()
  const rowRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ overflows: false, atStart: true, atEnd: true })

  const measure = useCallback(() => {
    const el = rowRef.current
    if (!el) return
    const overflows = el.scrollWidth > el.clientWidth + 1
    setEdges({
      overflows,
      atStart: el.scrollLeft <= 1,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    })
  }, [])

  useEffect(() => {
    const el = rowRef.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [measure])

  // Centre the picked child: pad the row so its ends can reach the middle (only
  // when it overflows — a short row is simply centred), then scroll to it
  const centered = useRef(false)
  const centre = useCallback(() => {
    const el = rowRef.current
    if (!el || centerIndex === undefined || centerIndex < 0) return
    const items = Array.from(el.children) as HTMLElement[]
    const target = items[centerIndex]
    if (!target) return
    el.style.paddingLeft = ''
    el.style.paddingRight = ''
    if (el.scrollWidth > el.clientWidth + 1) {
      el.style.paddingLeft = `${(el.clientWidth - items[0].offsetWidth) / 2}px`
      el.style.paddingRight = `${(el.clientWidth - items[items.length - 1].offsetWidth) / 2}px`
    }
    const left = target.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft
    el.scrollTo({ left: left - (el.clientWidth - target.offsetWidth) / 2, behavior: centered.current ? 'smooth' : 'auto' })
    centered.current = true
  }, [centerIndex])
  useLayoutEffect(() => { centre() }, [centre])
  useEffect(() => {
    if (centerIndex === undefined) return
    const el = rowRef.current
    if (!el) return
    const ro = new ResizeObserver(() => centre())
    ro.observe(el)
    return () => ro.disconnect()
  }, [centre, centerIndex])

  // Wrapped into rows (the full screen on desktop): as narrow as it can be
  // for the same number of rows, the last row never wider than those above —
  // even rows, not one long row and a few left over
  useLayoutEffect(() => {
    const el = rowRef.current
    const parent = el?.parentElement
    if (!el || !parent) return
    const balance = () => {
      el.style.maxWidth = ''
      el.style.alignSelf = ''
      const cs = getComputedStyle(el)
      if (cs.flexWrap !== 'wrap') return
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
      const gap = parseFloat(cs.columnGap) || 0
      const widths = (Array.from(el.children) as HTMLElement[]).map((c) => c.getBoundingClientRect().width)
      const room = el.clientWidth - pad
      // Each row's width at a given width, filled left to right
      const rowsAt = (max: number) => {
        const rows: number[] = []
        for (const w of widths) {
          const last = rows.length - 1
          if (last >= 0 && rows[last] + gap + w <= max) rows[last] += gap + w
          else rows.push(w)
        }
        return rows
      }
      const count = rowsAt(room).length
      if (count < 2) return
      const total = widths.reduce((a, w) => a + w, 0) + gap * (widths.length - 1)
      for (let max = Math.ceil(total / count); max <= room; max++) {
        const rows = rowsAt(max)
        const lastRow = rows[rows.length - 1]
        if (rows.length === count && rows.slice(0, -1).every((r) => r >= lastRow)) {
          // (a pixel spare, so a fraction of a pixel never pushes a choice down)
          el.style.maxWidth = `${max + pad + 1}px`
          el.style.alignSelf = 'center'
          return
        }
      }
    }
    balance()
    const ro = new ResizeObserver(balance)
    ro.observe(parent)
    return () => ro.disconnect()
  }, [children])

  const scroll = (direction: 1 | -1) => {
    const el = rowRef.current
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className={styles.group}>
      {!labelBelow && <div className={styles.labelRow}>
        {label}
        {edges.overflows && (
          <div className={styles.arrows}>
            <button
              type="button"
              className={`${styles.arrow} ${styles.arrowPrev}`}
              aria-label="Scroll back"
              disabled={edges.atStart}
              onClick={() => scroll(-1)}
            >
              <ArrowIcon size={24} />
            </button>
            <button
              type="button"
              className={styles.arrow}
              aria-label="Scroll forward"
              disabled={edges.atEnd}
              onClick={() => scroll(1)}
            >
              <ArrowIcon size={24} />
            </button>
          </div>
        )}
      </div>}
      <div ref={rowRef} {...rowProps} className={`${styles.scrollRow} ${rowClassName ?? ''}`}>
        {children}
      </div>
      {labelBelow && <div className={styles.labelRow}>{label}</div>}
    </div>
  )
}
