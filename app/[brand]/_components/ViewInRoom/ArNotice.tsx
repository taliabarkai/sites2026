'use client'

import type { ComponentType } from 'react'
import { Button } from '../Button'
import type { ArChoice } from './ViewInRoomV2'
import styles from './ArNotice.module.css'

type IconCmp = ComponentType<{ size?: number; color?: string; className?: string }>

/** Why View in Room can't open — each one the page can tell for itself */
export type ArProblem = 'no-ar' | 'in-app' | 'camera' | 'load' | 'no-wall'
export type ArPhone = 'iphone' | 'android'

interface ArProblemCopy { title: string; text: string; action: string; secondary?: string }

/** The words for each problem; the in-app browser's say which browser to open */
export function arProblemCopy(problem: ArProblem, phone: ArPhone): ArProblemCopy {
  const browser = phone === 'iphone' ? 'Safari' : 'Chrome'
  switch (problem) {
    case 'no-ar': return {
      title: 'View in Room isn’t available on this phone',
      text: 'Your phone can’t show AR. Try it on an iPhone or Android phone from the last few years.',
      action: 'OK',
    }
    case 'in-app': return {
      title: `Open in ${browser} to view it on your wall`,
      text: `View in Room doesn’t work inside this app’s browser. Tap ••• at the top, then Open in ${browser}.`,
      action: 'Copy link',
      secondary: 'Not now',
    }
    case 'camera': return {
      title: 'Allow camera access',
      text: 'View in Room uses your camera to show the canvas on your wall. Allow camera access for this site in your settings, then try again.',
      action: 'Try again',
      secondary: 'Cancel',
    }
    case 'load': return {
      title: 'View in Room didn’t load',
      text: 'Check your connection and try again.',
      action: 'Try again',
      secondary: 'Cancel',
    }
    case 'no-wall': return {
      title: 'Can’t find a wall yet',
      text: 'Move a step closer, point at a plain part of the wall, and turn on a light.',
      action: 'Keep looking',
      secondary: 'Close AR',
    }
  }
}

/**
 * When View in Room can't open: what happened and what to do. The content of a
 * centered pop-up on the product page (the caller puts it in a Modal); `no-wall`
 * shows over the camera on Android instead.
 */
export function ArNotice({ problem, phone, Icon, onAction, onSecondary, titleId }: {
  problem: ArProblem
  phone: ArPhone
  Icon?: IconCmp
  onAction?: () => void
  onSecondary?: () => void
  titleId?: string
}) {
  const copy = arProblemCopy(problem, phone)
  return (
    <div className={styles.notice}>
      {Icon && <span className={styles.icon} aria-hidden="true"><Icon size={24} /></span>}
      <h2 id={titleId} className={styles.title}>{copy.title}</h2>
      <p className={styles.text}>{copy.text}</p>
      <div className={styles.actions}>
        <Button variant="primary" className={styles.primary} onClick={onAction}>{copy.action}</Button>
        {copy.secondary && <Button variant="link" onClick={onSecondary}>{copy.secondary}</Button>}
      </div>
    </div>
  )
}

/** A row of choices: chips for words, swatches for colors */
function ChoiceRow({ label, items, value, onPick }: { label: string; items: ArChoice[]; value?: string; onPick?: (v: string) => void }) {
  const current = items.find((i) => i.value === value)?.label
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}{current && <> — <span className={styles.rowValue}>{current}</span></>}</span>
      <div className={styles.chips} role="group" aria-label={label}>
        {items.map((it) => it.hex ? (
          <button key={it.value} type="button" aria-label={it.label} aria-pressed={it.value === value}
            className={styles.swatch} style={{ ['--swatch' as string]: it.hex }} onClick={() => onPick?.(it.value)} />
        ) : (
          <button key={it.value} type="button" aria-pressed={it.value === value} className={styles.chip} onClick={() => onPick?.(it.value)}>{it.label}</button>
        ))}
      </div>
    </div>
  )
}

/**
 * iPhone, back from AR: Apple's AR viewer can't tell the page which chips were tapped,
 * so the page asks. Starts on the shopper's current choices; only the rows AR had show.
 * After Add to cart in Apple's banner, `confirmLabel` is the add (with the price for the picks).
 */
export function ArAfterChoice({ titleId, confirmLabel, materials, material, onMaterial, sizes, size, onSize, frameColors, frameColor, onFrameColor, onConfirm, onKeep }: {
  titleId?: string
  /** The button: "Update my design" by default */
  confirmLabel?: string
  materials?: ArChoice[] | null
  material?: string
  onMaterial?: (v: string) => void
  sizes: ArChoice[]
  size: string
  onSize?: (v: string) => void
  frameColors?: ArChoice[] | null
  frameColor?: string
  onFrameColor?: (v: string) => void
  onConfirm?: () => void
  onKeep?: () => void
}) {
  return (
    <div className={styles.notice}>
      <h2 id={titleId} className={styles.title}>{confirmLabel ? 'Which one should we add?' : 'Which one did you like?'}</h2>
      <p className={styles.text}>{confirmLabel ? 'Pick what you saw on your wall and we’ll add it to your cart.' : 'Pick what you saw on your wall and we’ll update your design.'}</p>
      <div className={styles.rows}>
        {materials && materials.length > 1 && <ChoiceRow label="Material" items={materials} value={material} onPick={onMaterial} />}
        <ChoiceRow label="Size" items={sizes} value={size} onPick={onSize} />
        {frameColors && frameColors.length > 1 && <ChoiceRow label="Frame color" items={frameColors} value={frameColor} onPick={onFrameColor} />}
      </div>
      <div className={styles.actions}>
        <Button variant="primary" className={styles.primary} onClick={onConfirm}>{confirmLabel ?? 'Update my design'}</Button>
        <Button variant="link" onClick={onKeep}>Keep my current choices</Button>
      </div>
    </div>
  )
}
