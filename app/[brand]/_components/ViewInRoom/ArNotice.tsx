'use client'

import type { ComponentType } from 'react'
import { Button } from '../Button'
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
