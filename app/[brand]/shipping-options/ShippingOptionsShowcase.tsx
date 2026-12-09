'use client'

import { useState, type CSSProperties } from 'react'
import { BRANDS } from '../_config/brands'
import { ShippingOptions } from '../_components/ShippingOptions'
import styles from './ShippingOptionsShowcase.module.css'

/**
 * The delivery-guarantee greens compared by the toggle. V1 is each theme's own
 * `--colors-delivery-guarantee`; Current and V2 come from globals.css
 * (`--delivery-guarantee-green-*`). `hex` is only the label printed under each
 * toggle — keep it in step with the CSS.
 */
const GREEN_VERSIONS = [
  { key: 'current', label: 'Current', hex: '#00BF63', color: 'var(--delivery-guarantee-green-current)' },
  { key: 'v1', label: 'V1', hex: '#166534', color: undefined },
  { key: 'v2', label: 'V2', hex: '#008844', color: 'var(--delivery-guarantee-green-v2)' },
] as const

type GreenKey = (typeof GREEN_VERSIONS)[number]['key']

const EMOJI = '🎄'

/** Where the 🎄 sits on the guarantee line, or no emoji at all */
const EMOJI_OPTIONS = [
  { key: 'none', label: 'No emoji', example: 'Text only' },
  { key: 'before', label: 'Before', example: `${EMOJI} Text` },
  { key: 'after', label: 'After', example: `Text ${EMOJI}` },
] as const

type EmojiKey = (typeof EMOJI_OPTIONS)[number]['key']

/**
 * The shipping options step at mobile size (375 × 690), once per brand, side
 * by side — each frame carries its own data-theme, so all five themes show at
 * once. The toggles swap the "Christmas delivery guaranteed" line in every
 * frame: its green (Current / V1 / V2), and whether a 🎄 sits before or after it.
 */
export function ShippingOptionsShowcase() {
  const [green, setGreen] = useState<GreenKey>('v1')
  const [emoji, setEmoji] = useState<EmojiKey>('none')

  // Current and V2 are set inside the themed frame, so they win over the
  // theme's own value; V1 sets nothing and the theme's token shows through
  const override = GREEN_VERSIONS.find((v) => v.key === green)?.color
  const screenStyle = (override ? { '--colors-delivery-guarantee': override } : undefined) as CSSProperties | undefined

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Shipping Options</h1>

        <div className={styles.toggles}>
          <div className={styles.versions} role="group" aria-label="Delivery-guarantee green">
            {GREEN_VERSIONS.map((v) => (
              <button
                key={v.key}
                type="button"
                aria-pressed={green === v.key}
                onClick={() => setGreen(v.key)}
                className={`${styles.version} ${green === v.key ? styles.versionOn : ''}`}
              >
                <span className={styles.versionLabel}>{v.label}</span>
                <span className={styles.versionHex} style={{ color: v.color ?? 'var(--colors-delivery-guarantee)' }}>
                  {v.hex}
                </span>
              </button>
            ))}
          </div>

          <div className={styles.versions} role="group" aria-label="Christmas tree emoji">
            {EMOJI_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={emoji === o.key}
                onClick={() => setEmoji(o.key)}
                className={`${styles.version} ${emoji === o.key ? styles.versionOn : ''}`}
              >
                <span className={styles.versionLabel}>{o.label}</span>
                <span className={styles.versionHex}>{o.example}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <ul className={styles.row}>
        {BRANDS.map((b) => (
          <li key={b.key} className={styles.item}>
            <div className={styles.meta}>
              <span className={styles.badge} title={b.label}>{b.shortLabel}</span>
            </div>
            <div className={styles.frameReset}>
              <div data-theme={b.key} className={styles.frame}>
                <div className={styles.screen} style={screenStyle}>
                  <ShippingOptions
                    brand={b.key}
                    guaranteeEmoji={emoji === 'none' ? undefined : EMOJI}
                    guaranteeEmojiPosition={emoji === 'before' ? 'before' : 'after'}
                  />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
