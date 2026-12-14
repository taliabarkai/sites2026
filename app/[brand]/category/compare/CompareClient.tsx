'use client'

// Side-by-side phone frames (375 or 390px) of /category/v5 with its options
// switched on one scenario at a time. Each frame is the real page in an
// iframe, so media queries see the frame's width; the badge under it measures
// the toolbar. /category/final reuses it with the final screens only.

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getBrandFromPathname } from '../../_config/brands'
import styles from './Compare.module.css'

const BRANDS = [
  ['oal', 'OAL'], ['tgr', 'TGR'], ['lal', 'LAL'], ['ib', 'IB'], ['mnn', 'MNN'],
] as const

/** `group` puts consecutive frames under one heading, such as "Current" and "New". */
export type Frame = { label: string; query: string; note?: string; group?: string; current?: boolean; optionA?: boolean }

/** Consecutive frames that share a group, in order. Ungrouped frames get an empty heading. */
function groupFrames(frames: Frame[]): { name: string; frames: Frame[] }[] {
  const groups: { name: string; frames: Frame[] }[] = []
  for (const f of frames) {
    const name = f.group ?? ''
    const last = groups[groups.length - 1]
    if (last && last.name === name) last.frames.push(f)
    else groups.push({ name, frames: [f] })
  }
  return groups
}
export type Scenario = { title: string; note: string; frames: Frame[] }

const SCENARIOS: Scenario[] = [
  {
    title: 'Count, filters and 2 grids',
    note: 'Same features as the live site. The item count moves next to the title and the filter button gets smaller.',
    frames: [
      { label: 'Current (live)', query: 'layout=current', current: true },
      { label: 'New · filter icon only', query: '' },
      { label: 'New · “Filters” label', query: 'label=1' },
    ],
  },
  {
    title: '+ Third feed',
    note: 'Adds the images-only 3-column grid to the toggle.',
    frames: [
      { label: 'New · filter icon only', query: 'feed3=1' },
      { label: 'New · “Filters” label', query: 'feed3=1&label=1' },
    ],
  },
  {
    title: '+ Product / Model view',
    note: 'Adds the image view button but keeps the 1 / 2 column toggle, with no third feed.',
    frames: [
      { label: 'New · filter icon only', query: 'view=1' },
      { label: 'New · “Filters” label', query: 'view=1&label=1' },
      { label: 'Option A · icon segments', query: 'view=seg&label=1', optionA: true },
    ],
  },
  {
    title: '+ Third feed + Product / Model view',
    note: 'Adds the image view button. This is the full set of new controls.',
    frames: [
      { label: 'New · filter icon only', query: 'feed3=1&view=1' },
      { label: 'New · “Filters” label', query: 'feed3=1&view=1&label=1' },
      { label: 'Option A · icon segments', query: 'feed3=1&view=seg&label=1', optionA: true },
    ],
  },
  {
    title: 'Every control, Filters on its own row',
    note: 'Below 390px, Filters takes the full width and the view button and grid share the row underneath. From 390px it goes back to one row with the Filters icon. Switch to 390px to compare.',
    frames: [
      {
        label: 'Current (live)',
        note: 'For reference.',
        query: 'layout=current',
        current: true,
      },
      {
        label: 'New · third grid + Product / Model view, two rows',
        note: 'Filters full width; view button on the left, the 1 / 2 / 3 grid on the right.',
        query: 'feed3=1&view=1&stack=1',
      },
    ],
  },
]

export const FRAME_WIDTHS = [375, 390] as const
export type FrameWidth = (typeof FRAME_WIDTHS)[number]

/**
 * Space left at the end of the toolbar row; negative means it does not fit.
 * Controls are measured at their natural width: flexbox would otherwise
 * squeeze them (dropping icons) and hide how much room is really missing.
 */
function measureSpare(doc: Document): number | null {
  const bar = doc.querySelector<HTMLElement>('[data-plp-toolbar]')
  if (!bar) return null
  // Auto margins (option A pushes its toggles right) would fill the gap and
  // hide the spare room, so pack everything left while measuring.
  const parts = [bar, ...bar.querySelectorAll<HTMLElement>('*')]
  const saved = parts.map((el) => [el.style.flexShrink, el.style.marginLeft])
  parts.forEach((el) => { el.style.flexShrink = '0'; el.style.marginLeft = '0' })

  // A bar can wrap onto rows (Filters on its own row): check each row, and
  // skip a control that spans the whole row since it fits by definition.
  const box = bar.getBoundingClientRect()
  const cs = doc.defaultView?.getComputedStyle(bar)
  const padLeft = parseFloat(cs?.paddingLeft ?? '0')
  const padRight = parseFloat(cs?.paddingRight ?? '0')
  const limit = Math.min(box.right, doc.documentElement.clientWidth) - padRight
  const rowWidth = limit - (box.left + padLeft)
  const visible = [...bar.children].filter((c) => (c as HTMLElement).offsetParent !== null)
  const rows = new Map<number, number>()
  for (const c of visible) {
    const r = c.getBoundingClientRect()
    if (r.width >= rowWidth - 1) continue
    const top = Math.round(r.top)
    rows.set(top, Math.max(rows.get(top) ?? -Infinity, r.right))
  }
  const spare = rows.size ? Math.min(...[...rows.values()].map((right) => limit - right)) : 0

  parts.forEach((el, i) => { [el.style.flexShrink, el.style.marginLeft] = saved[i] })
  return Math.round(spare)
}

function PhoneFrame({ brand, frame, width, noSlider }: { brand: string; frame: Frame; width: FrameWidth; noSlider?: boolean }) {
  const [spare, setSpare] = useState<number | null>(null)
  const ref = useRef<HTMLIFrameElement>(null)
  const src = `/${brand}/category/v5${frame.query ? `?${frame.query}` : ''}`

  const measure = useCallback(() => {
    const doc = ref.current?.contentDocument
    if (doc?.querySelector('[data-plp-toolbar]')) setSpare(measureSpare(doc))
  }, [])

  // Wait for web fonts so label widths are final, then once more after hydration.
  const onLoad = useCallback(() => {
    ref.current?.contentDocument?.fonts.ready.then(() => {
      measure()
      setTimeout(measure, 600)
    })
  }, [measure])

  // A new frame width re-runs the page's media queries: measure again.
  useEffect(() => {
    const t = setTimeout(measure, 150)
    return () => clearTimeout(t)
  }, [width, measure])

  const fits = spare !== null && spare >= 0
  return (
    <figure className={styles.frame}>
      <figcaption className={styles.frameCaption}>
        <span className={`${styles.frameLabel} ${frame.optionA ? styles.frameLabelA : ''}`}>{frame.label}</span>
        {frame.note && <span className={styles.frameNote}>{frame.note}</span>}
      </figcaption>
      <iframe
        ref={ref}
        key={src}
        src={src}
        title={`${frame.label}, ${width}px`}
        className={`${styles.iframe} ${frame.optionA ? styles.iframeA : ''}`}
        style={{ width }}
        onLoad={onLoad}
      />
      <div className={styles.frameMeta}>
        {frame.current ? (
          <span className={styles.metaMuted}>Live layout, rebuilt</span>
        ) : spare === null ? (
          <span className={styles.metaMuted}>Measuring…</span>
        ) : (
          <span className={fits ? styles.fit : styles.slides}>
            {fits
              ? `Fits ${width}px · ${spare}px to spare`
              : noSlider ? `Doesn’t fit · ${-spare}px too wide` : `Doesn’t fit · slides ${-spare}px sideways`}
          </span>
        )}
        <a href={src} target="_blank" rel="noreferrer" className={styles.openLink}>Open</a>
      </div>
    </figure>
  )
}

const DEFAULT_LEDE = 'Every frame is the real page at the screen width you pick. Tap the controls inside a frame to try them. When the bar is wider than the screen it slides sideways; swipe it inside the frame. Option A shows icons only below 390px and adds the words from 390px.'

export default function CompareClient({
  initialWidth,
  scenarios = SCENARIOS,
  title = 'Category bar: current vs new',
  lede = DEFAULT_LEDE,
  route = 'compare',
  noSlider = false,
}: {
  initialWidth: FrameWidth
  scenarios?: Scenario[]
  title?: string
  lede?: string
  /** The page's own segment under /category, for the brand links. */
  route?: string
  /** A page whose design must fit without sliding: overflow reads as too wide. */
  noSlider?: boolean
}) {
  const brand = getBrandFromPathname(usePathname())
  const [width, setWidth] = useState<FrameWidth>(initialWidth)

  // Keep the width in the URL so a shared link and the brand links keep it.
  const chooseWidth = (w: FrameWidth) => {
    setWidth(w)
    window.history.replaceState(null, '', w === 375 ? window.location.pathname : `?w=${w}`)
  }
  const widthQuery = width === 375 ? '' : `?w=${width}`

  return (
    <main className={styles.page}>
      <header className={styles.intro}>
        {/* Title with the width and brand toggles beside it, so the frames start high on the page. */}
        <div className={styles.introRow}>
          <h1 className={styles.title}>{title}</h1>
          <div className={styles.toggles}>
            <div role="group" aria-label="Screen width" className={styles.brands}>
              {FRAME_WIDTHS.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-pressed={width === w}
                  onClick={() => chooseWidth(w)}
                  className={`${styles.brandLink} ${width === w ? styles.brandLinkOn : ''}`}
                >
                  {w}px
                </button>
              ))}
            </div>
            <nav aria-label="Brand" className={styles.brands}>
              {BRANDS.map(([key, label]) => (
                <Link
                  key={key}
                  href={`/${key}/category/${route}${widthQuery}`}
                  aria-current={key === brand ? 'page' : undefined}
                  className={`${styles.brandLink} ${key === brand ? styles.brandLinkOn : ''}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        {lede && <p className={styles.lede}>{lede}</p>}
      </header>

      {scenarios.map((s, i) => (
        <section key={s.title} className={styles.scenario} aria-labelledby={`scenario-${i}`}>
          <h2 id={`scenario-${i}`} className={styles.scenarioTitle}>
            <span className={styles.step}>{i + 1}</span>
            {s.title}
          </h2>
          <p className={styles.note}>{s.note}</p>
          <div className={styles.row}>
            {groupFrames(s.frames).map((g, gi) => (
              <div key={`${g.name}-${gi}`} className={styles.group}>
                {g.name && <h3 className={styles.groupTitle}>{g.name}</h3>}
                <div className={styles.groupFrames}>
                  {g.frames.map((f) => (
                    <PhoneFrame key={f.query + f.label} brand={brand} frame={f} width={width} noSlider={noSlider} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
