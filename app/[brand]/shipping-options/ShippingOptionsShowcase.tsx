'use client'

import { useState, type CSSProperties } from 'react'
import { BRANDS } from '../_config/brands'
import { ShippingOptions } from '../_components/ShippingOptions'
import styles from './ShippingOptionsShowcase.module.css'

/**
 * The delivery-guarantee greens compared by the toggle. V3 is each theme's own
 * `--colors-delivery-guarantee`; Current is the live site's green, from
 * globals.css (`--delivery-guarantee-green-current`). `hex` is only the label
 * printed under each toggle — keep it in step with the CSS.
 */
const GREEN_VERSIONS = [
  { key: 'current', label: 'Current', hex: '#00BF63', color: 'var(--delivery-guarantee-green-current)' },
  { key: 'v3', label: 'V3', hex: '#166534', color: undefined },
] as const

type GreenKey = (typeof GREEN_VERSIONS)[number]['key']

/**
 * The shipping options step at mobile size (375 × 690), once per brand, side
 * by side — each frame carries its own data-theme, so all five themes show at
 * once. The Current / V3 toggle swaps the "Christmas delivery guaranteed" green in
 * every frame.
 */
export function ShippingOptionsShowcase() {
  const [green, setGreen] = useState<GreenKey>('v3')

  // Current is set inside the themed frame, so it wins over the theme's own
  // value; V3 sets nothing and the theme's token shows through
  const override = GREEN_VERSIONS.find((v) => v.key === green)?.color
  const screenStyle = (override ? { '--colors-delivery-guarantee': override } : undefined) as CSSProperties | undefined

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Shipping Options</h1>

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
                  <ShippingOptions brand={b.key} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
