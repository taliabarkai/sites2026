'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { readFlow } from '../../_config/demoParams'
import { getFlowConfig } from '../../_config/flow'
import {
  SHIPPING_BARS,
  SHIPPING_BAR_PARAM,
  SHIPPING_DESIGNS,
  SHIPPING_DESIGN_OPTIONS,
  SHIPPING_DESIGN_PARAM,
  SHIPPING_FONTS,
  SHIPPING_TONES,
  SHIPPING_TONE_PARAM,
  SHIPPING_FONT_PARAM,
  readShippingBar,
  readShippingDesign,
  readShippingFont,
  readShippingTone,
} from '../ShippingOptions'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

/** Every design that isn't Option 1 or Option 2 */
const OTHER_DESIGNS = SHIPPING_DESIGNS.filter((d) => !SHIPPING_DESIGN_OPTIONS.some((o) => o.value === d.value))

/**
 * Demo controls for the bag page's Shipping Options: Option 1 (recommended)
 * and Option 2 (V3, line with background) side by side for a quick switch,
 * Other for the rest of the designs from /[brand]/shipping-options, the
 * badge's colour (light or dark) and font size, and the topline's colour. All in the URL
 * (`?shipdesign=v2&shiptone=dark&shipfont=text2`).
 * Only in the flows that choose shipping in the bag.
 *
 * In the header bar on desktop (`className` styles each chip, `wrapperClassName`
 * the row); `inPage` for mobile, centred over the section it changes.
 */
export function ShippingDesignToggle({
  className,
  wrapperClassName,
  inPage = false,
}: {
  className?: string
  wrapperClassName?: string
  inPage?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const current = readShippingDesign(searchParams)
  const font = readShippingFont(searchParams)
  const bar = readShippingBar(searchParams)
  const tone = readShippingTone(searchParams)
  // Without Shipping Options in the bag, only the topline's colour is left to switch
  const shippingInCart = getFlowConfig(readFlow(searchParams)).shipping === 'cart'
  if (!shippingInCart && inPage) return null

  /** Rewrites only this key; anything else on the URL survives. */
  const select = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(key, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const chip = inPage ? styles.cartSizeToggle : className
  const other = OTHER_DESIGNS.find((d) => d.value === current)
  const fontLabel = SHIPPING_FONTS.find((f) => f.value === font)!.label
  const barLabel = SHIPPING_BARS.find((b) => b.value === bar)!.label

  const topline = (
    <Dropdown label={`Topline: ${barLabel}`} title="Christmas topline colour" className={chip}>
      {(close) => (
        <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
          {SHIPPING_BARS.map((b) => (
            <button
              key={b.value}
              type="button"
              aria-pressed={b.value === bar}
              onClick={() => {
                select(SHIPPING_BAR_PARAM, b.value)
                close()
              }}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  )

  if (!shippingInCart) return <div className={`${styles.demoControls} ${wrapperClassName ?? ''}`}>{topline}</div>

  return (
    <div className={`${styles.demoControls} ${inPage ? styles.inPageControl : (wrapperClassName ?? '')}`}>
      <div className={chip} role="group" aria-label="Shipping design">
        {SHIPPING_DESIGN_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={current === o.value}
            title={SHIPPING_DESIGNS.find((d) => d.value === o.value)!.label}
            onClick={() => select(SHIPPING_DESIGN_PARAM, o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <Dropdown label={other ? `Other: ${other.label}` : 'Other'} title="Other shipping designs" className={chip}>
        {(close) => (
          <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
            {OTHER_DESIGNS.map((d) => (
              <button
                key={d.value}
                type="button"
                aria-pressed={d.value === current}
                onClick={() => {
                  select(SHIPPING_DESIGN_PARAM, d.value)
                  close()
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}
      </Dropdown>

      <Dropdown
        label={`Badge: ${SHIPPING_TONES.find((t) => t.value === tone)!.label}`}
        title="Badge and line colour"
        className={chip}
      >
        {(close) => (
          <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
            {SHIPPING_TONES.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={t.value === tone}
                onClick={() => {
                  select(SHIPPING_TONE_PARAM, t.value)
                  close()
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </Dropdown>

      <Dropdown label={`Font: ${fontLabel}`} title="Badge font size" className={chip}>
        {(close) => (
          <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
            {SHIPPING_FONTS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={f.value === font}
                onClick={() => {
                  select(SHIPPING_FONT_PARAM, f.value)
                  close()
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </Dropdown>

      {topline}
    </div>
  )
}
