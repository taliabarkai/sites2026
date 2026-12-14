'use client'

import { useEffect, useRef, useState, type ComponentType, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Button } from '../Button'
import type { PartPoint } from '../NecklacePreview'
import styles from './PersonalizeFullscreen.module.css'

type IconCmp = ComponentType<{ size?: number; color?: string; className?: string }>

/** A part of the necklace a V2 tab floats by */
export type FullscreenTabPart = 'chain' | 'letter' | 'stone' | 'heart' | 'coin'

/** One step of the full screen: what it's called, what's chosen in it, and its fields. */
export type FullscreenStepView = {
  id: string
  label: string
  /** What's chosen, beside the step's name in the list ("F", "Red", "0.03 ct, Round") */
  summary: string
  content: ReactNode
  /** V2: the tab's little picture of what's chosen — its image, its color, or a short text ("N", "♋") */
  thumb?: { image?: string; color?: string; text?: string }
  /** V2: where its tab floats — over or under its piece, or beside the chain */
  tab?: { part: FullscreenTabPart; place: 'above' | 'below' | 'beside'; align?: 'center' | 'start' | 'end' }
}

export type PersonalizeFullscreenProps = {
  open: boolean
  onClose: () => void
  /** The product's name, top left */
  title: string
  /** Its price as shown ("$221"), under the name */
  price: string
  steps: FullscreenStepView[]
  /** The necklace */
  stage: ReactNode
  /** TitleIcon: before "Personalize your necklace" — the wand the page's Your Personalization tab uses */
  icons: { ArrowIcon: IconCmp; XIcon: IconCmp; TitleIcon: IconCmp; CheckmarkIcon: IconCmp }
  /** V1: the steps in a sheet at the bottom. V2: tabs floating on the necklace. */
  version?: 'v1' | 'v2'
  /** V2: where a part of the necklace hangs, as fractions of the stage — asked once, as the tabs come in */
  locate?: (part: FullscreenTabPart) => PartPoint | null
}

/** V2: just the necklace (Personalize), its tabs (Done), or one tab's choices (Apply) */
type FloatMode = 'view' | 'tabs' | 'option'

/** V2: how far a tab stands off its piece — clear of the letter, the coin and the diamond; the heart's close under it */
const TAB_GAP: Record<FullscreenTabPart, string> = {
  chain: '0px', letter: 'var(--spacing-lg)', coin: 'var(--spacing-lg)', stone: 'var(--spacing-lg)', heart: 'var(--spacing-xxs)',
}

/** How far the sheet sits open: just its handle and "Customize", the list of steps, or one step. */
type SheetLevel = 'peek' | 'list' | 'step'

/** A drag on the handle this far (px) moves the sheet a level; less is a tap. */
const SWIPE = 30

/**
 * Phase 2: the shopper's design in full screen, on the preview's own ground.
 *
 * It opens with the necklace and, at the bottom, only a handle and
 * "Personalize your necklace". The first time, swiping it up (or tapping) starts on step 1.
 * A step: its title and place ("Material 1/5") centred, its fields, and the
 * arrows in the bottom corners — back on the left, next on the right (next
 * from the last step goes round to the first). Once the shopper has been through every
 * step, a checkmark at the top right of each step finishes, and the handle
 * opens the list of steps instead — each part's name and what's chosen, to
 * pick the one to change — with Done, the primary button, under it.
 * Swiping down goes back a level. The necklace hangs from the top of the
 * screen and can be dragged throughout. The X leaves at any point,
 * everything chosen kept.
 *
 * V2 has no sheet: one button at the bottom. Personalize brings out a tab
 * floating by each part of the necklace (its picture and name), fixed where
 * the part hangs; a tab's choices float over the canvas, and Apply goes back
 * to the tabs. Done — or a tap on the empty canvas — leaves personalizing,
 * back to the necklace alone. The X still leaves full screen from anywhere.
 *
 * Always in the DOM — it fades in and the sheet slides up, as FloatingCart's
 * panel does. The stage mounts on first open.
 */
export function PersonalizeFullscreen({ open, onClose, title, price, steps, stage, icons, version = 'v1', locate }: PersonalizeFullscreenProps) {
  const { ArrowIcon, XIcon, TitleIcon, CheckmarkIcon } = icons
  const [level, setLevel] = useState<SheetLevel>('peek')
  const [active, setActive] = useState(0)
  const [opened, setOpened] = useState(false)
  // Been through every step (reached the last): from then on Customize opens the list
  const [toured, setToured] = useState(false)
  const doneRef = useRef<HTMLButtonElement>(null)
  const dragFrom = useRef<number | null>(null)

  // V2
  const [mode, setMode] = useState<FloatMode>('view')
  const [spots, setSpots] = useState<Record<string, PartPoint>>({})
  const tapFrom = useRef<{ x: number; y: number } | null>(null)

  // Each visit starts with the sheet down (V2: the necklace alone)
  useEffect(() => {
    if (!open) return
    setOpened(true)
    setLevel('peek')
    setMode('view')
    doneRef.current?.focus({ preventScroll: true })
    // The page underneath stays put
    const html = document.documentElement
    const was = html.style.overflow
    html.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = was
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const last = steps.length - 1
  const select = (i: number) => {
    const next = Math.max(0, Math.min(last, i))
    setActive(next)
    setLevel('step')
    if (next === last) setToured(true)
  }
  // Up from the handle: the first time, straight into step 1; after a full tour, the list
  const up = () => {
    if (level !== 'peek') return
    if (toured) setLevel('list')
    else select(0)
  }

  const down = () => setLevel((l) => (l === 'step' ? 'list' : 'peek'))
  const step = steps[active]

  // The handle: swipe up or down a level, or tap — up from the peek, down
  // otherwise. The release is heard wherever it lands (a swipe ends off the handle).
  const levelRef = useRef(level)
  levelRef.current = level
  const upRef = useRef(up)
  upRef.current = up
  const onDragStart = (e: ReactPointerEvent<HTMLButtonElement>) => {
    dragFrom.current = e.clientY
    const onRelease = (u: PointerEvent) => {
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onCancel)
      if (dragFrom.current === null) return
      const dy = u.clientY - dragFrom.current
      dragFrom.current = null
      if (dy < -SWIPE) upRef.current()
      else if (dy > SWIPE) down()
      else if (levelRef.current === 'peek') upRef.current()
      else down()
    }
    const onCancel = () => {
      dragFrom.current = null
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onCancel)
    }
    window.addEventListener('pointerup', onRelease)
    window.addEventListener('pointercancel', onCancel)
  }
  const handleLabel = level === 'peek' ? 'Personalize your necklace' : level === 'list' ? 'Hide' : 'Back to all steps'

  // ── V2 ──
  const floating = version === 'v2'
  // Personalize: each tab placed where its part hangs now, and kept there
  const showTabs = () => {
    const next: Record<string, PartPoint> = {}
    for (const st of steps) {
      if (!st.tab) continue
      const p = locate?.(st.tab.part)
      if (p) next[st.id] = p
    }
    setSpots(next)
    setMode('tabs')
  }
  const mainAction = mode === 'view' ? showTabs : mode === 'tabs' ? () => setMode('view') : () => setMode('tabs')
  const mainLabel = mode === 'view' ? 'Personalize' : mode === 'tabs' ? 'Done' : 'Apply'
  // A tap on the empty canvas (not the necklace, which keeps its own touches) leaves personalizing
  const onStageDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    tapFrom.current = mode === 'tabs' && !(e.target as HTMLElement).closest('[data-tab]') ? { x: e.clientX, y: e.clientY } : null
  }
  const onStageUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const from = tapFrom.current
    tapFrom.current = null
    if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) setMode('view')
  }
  const tabStyle = (st: FullscreenStepView) => {
    const p = spots[st.id]
    if (!p || !st.tab) return undefined
    const { part, place, align = 'center' } = st.tab
    // The material: in the middle, in the open space between the two strands
    if (part === 'chain') return { left: '50%', top: `${p.y * 100}%`, transform: 'translate(-50%, -50%)' }
    // A piece: off its outline as drawn, by its gap
    const b = p.box ?? { left: p.x, right: p.x, top: p.y, bottom: p.y }
    const cx = (b.left + b.right) / 2
    const gap = TAB_GAP[part]
    // 'end': off to the left (ending at the piece's middle); 'start': off to the right;
    // centred otherwise — near an edge, leaning inward to stay on screen
    const lean = align === 'end' ? '-100%' : align === 'start' ? '0%' : cx < 0.22 ? '-20%' : cx > 0.78 ? '-80%' : '-50%'
    if (place === 'beside') return { left: `${b.right * 100}%`, top: `${((b.top + b.bottom) / 2) * 100}%`, transform: `translate(${gap}, -50%)` }
    if (place === 'above') return { left: `${cx * 100}%`, top: `${b.top * 100}%`, transform: `translate(${lean}, calc(-100% - ${gap}))` }
    return { left: `${cx * 100}%`, top: `${b.bottom * 100}%`, transform: `translate(${lean}, ${gap})` }
  }
  const optionStep = mode === 'option' ? step : undefined

  return (
    <div
      className={`${styles.root} ${open ? styles.rootOpen : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: your design`}
      aria-hidden={!open}
      inert={!open}
    >
      {/* The product and its price on the left; on the right the way out, everything chosen kept */}
      <div className={styles.topBar}>
        <div className={styles.product}>
          <p className={styles.productName}>{title}</p>
          <p className={styles.productPrice}>{price}</p>
        </div>
      <div className={styles.topActions}>
        <button ref={doneRef} type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <XIcon size={24} />
        </button>
      </div>
      </div>

      <div className={styles.stage} onPointerDown={floating ? onStageDown : undefined} onPointerUp={floating ? onStageUp : undefined}>
        <div className={styles.stageFrame}>
          {opened && stage}
          {/* V2: a tab by each part, fixed where it hung when they came in */}
          {floating && mode === 'tabs' && steps.map((st, i) => {
            const style = tabStyle(st)
            if (!style) return null
            return (
              <button key={st.id} type="button" data-tab className={styles.floatTab} style={style} onClick={() => { setActive(i); setMode('option') }}>
                {st.thumb && <span className={styles.floatTabThumb} aria-hidden="true">
                  {st.thumb?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={st.thumb.image} alt="" />
                  ) : st.thumb?.color ? (
                    <span className={styles.floatTabColor} style={{ backgroundColor: st.thumb.color }} />
                  ) : (
                    <span className={`${styles.floatTabText} ${(st.thumb?.text?.length ?? 0) > 2 ? styles.floatTabTextSmall : ''}`}>{st.thumb?.text}</span>
                  )}
                </span>}
                {st.label}
              </button>
            )
          })}
        </div>
      </div>

      {floating && (
        /* V2: no sheet — a tab's choices float over the canvas, then one button */
        <div className={styles.floatBottom}>
          {optionStep && (
            <div key={optionStep.id} className={styles.floatPanel}>
              <p className={styles.stepTitle}>{optionStep.label}</p>
              {optionStep.content}
            </div>
          )}
          <Button variant="primary" className={styles.cta} onClick={mainAction}>{mainLabel}</Button>
        </div>
      )}

      {!floating && <div className={`${styles.sheet} ${open ? styles.sheetOpen : ''}`}>
        {/* The handle, and under it "Personalize your necklace" until a step is open */}
        <button
          type="button"
          className={styles.handle}
          onPointerDown={onDragStart}
          // (Keyboard: Enter / Space; a pointer is handled on its release)
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (level === 'peek') up(); else down() } }}
          aria-label={handleLabel}
          aria-expanded={level !== 'peek'}
        >
          <span className={styles.handleBar} aria-hidden="true" />
          {level !== 'step' && <span className={styles.handleTitle}><TitleIcon size={20} />Personalize your necklace</span>}
        </button>

        {level === 'list' && (
          /* ── Every step: its name and what's chosen; a tap opens it ── */
          <ul className={styles.stepList}>
            {steps.map((s, i) => (
              <li key={s.id}>
                <button type="button" className={styles.stepRow} onClick={() => select(i)}>
                  <span className={styles.stepRowLabel}>{s.label}</span>
                  <span className={styles.stepRowValue}>{s.summary}</span>
                  <ArrowIcon size={20} className={styles.stepRowArrow} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {level === 'list' && (
          /* Finished: the primary button under the steps */
          <Button variant="primary" className={styles.cta} onClick={onClose}>Done</Button>
        )}

        {level === 'step' && step && (
          /* ── A step: its name and place, arrows either side, its fields ── */
          <>
            {/* The step's title and place, centred */}
            <div className={styles.stepHead}>
              <p className={styles.stepTitle} aria-live="polite">
                {step.label}
                <span className={styles.stepCount}>{active + 1}/{steps.length}</span>
              </p>
              {/* Every step seen: a checkmark at the top right finishes from any step */}
              {toured && (
                <button type="button" className={styles.stepDone} onClick={onClose} aria-label="Done">
                  <CheckmarkIcon size={24} />
                </button>
              )}
            </div>
            <div key={step.id} className={styles.stepBody}>{step.content}</div>
            {/* Back bottom left, next bottom right */}
            <div className={styles.stepNav}>
              <button
                type="button"
                className={`${styles.arrow} ${styles.arrowBack}`}
                onClick={() => select(active - 1)}
                disabled={active === 0}
                aria-label={active > 0 ? `Back to ${steps[active - 1].label}` : 'Back'}
              >
                <ArrowIcon size={20} />
              </button>
              <button
                type="button"
                className={styles.arrow}
                // From the last step, round to the first
                onClick={() => select(active < last ? active + 1 : 0)}
                aria-label={`Next: ${steps[active < last ? active + 1 : 0].label}`}
              >
                <ArrowIcon size={20} />
              </button>
            </div>
          </>
        )}
      </div>}
    </div>
  )
}
