'use client'

import { useId, useState } from 'react'
import { usePathname } from 'next/navigation'
import { getBrandFromPathname, type BrandKey } from '../../_config/brands'
import * as oalIcons from '@/src/components/icons/oal'
import * as mnnIcons from '@/src/components/icons/mnn'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons from '@/src/components/icons/ib'
import styles from './ShippingOptions.module.css'

const BRAND_ICONS = {
  oal: oalIcons,
  mnn: mnnIcons,
  tgr: tgrIcons,
  lal: lalIcons,
  ib: ibIcons,
} as const

export interface ShippingMethod {
  id: string
  name: string
  /** Delivery window, e.g. "Get it by Mon, Dec 21 - Tue, Dec 22" */
  estimate: string
  /** Shown as "FREE" when 0 */
  price: number
  /** Green line under the estimate, e.g. "Guaranteed Delivery by Christmas" */
  guarantee?: string
  /**
   * Draw the guarantee line as a badge-style tag (background, optional gift
   * icon) in its own row, instead of plain green text
   */
  guaranteeStyle?: Omit<ShippingBadge, 'text'>
  /** Extra plain line, e.g. "Tracked shipping" */
  note?: string
  /** A tag on the card's top-right corner */
  badge?: ShippingBadge
}

export interface ShippingBadge {
  text: string
  /**
   * subtle: pale green with green text. solid: green with white text.
   * plain: green text with no background (for the guarantee line as a tag).
   */
  tone: 'subtle' | 'solid' | 'plain'
  /** The brand's gift icon before the text */
  withGiftIcon?: boolean
}

export const DEFAULT_SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'free',
    name: 'Free Shipping',
    estimate: 'Get it by Tue, Dec 22 - Wed, Dec 23',
    price: 0,
  },
  {
    id: 'express',
    name: 'Express Shipping',
    estimate: 'Get it by Thu, Dec 17 - Fri, Dec 18',
    price: 14.95,
    guarantee: 'Guaranteed Delivery by Christmas',
    badge: { text: 'Arrives by Christmas', tone: 'solid', withGiftIcon: true },
  },
]

const CARRIERS = [
  { src: '/images/carriers/usps.svg', alt: 'USPS' },
  { src: '/images/carriers/fedex.svg', alt: 'FedEx' },
  { src: '/images/carriers/dhl.svg', alt: 'DHL' },
]

const TONE_CLASS: Record<ShippingBadge['tone'], string> = {
  subtle: styles.badgeSubtle,
  solid: styles.badgeSolid,
  plain: styles.badgePlain,
}

const formatPrice = (price: number) => (price === 0 ? 'FREE' : `$${price}`)

export interface ShippingOptionsProps {
  /** Which brand's icons to use. Defaults to the brand in the URL. */
  brand?: BrandKey
  title?: string
  /** "Ship to:" and the country's flag beside the title */
  showShipTo?: boolean
  methods?: ShippingMethod[]
  defaultMethodId?: string
  /** The shipment-protection card */
  showProtection?: boolean
  protectionPrice?: number
  protectionDescription?: string
  defaultProtected?: boolean
}

/**
 * The checkout's shipping step: an optional ship-to country, one card per
 * shipping method (each with an optional corner badge), an optional
 * shipment-protection switch, and the carriers that deliver.
 */
export function ShippingOptions({
  brand: brandProp,
  title = 'Shipping',
  showShipTo = false,
  methods = DEFAULT_SHIPPING_METHODS,
  defaultMethodId,
  showProtection = true,
  protectionPrice = 3,
  protectionDescription = 'Covers damage, loss & theft',
  defaultProtected = true,
}: ShippingOptionsProps) {
  const pathname = usePathname()
  const brand = brandProp ?? getBrandFromPathname(pathname)
  const { CheckmarkIcon, DeliveryBoxIcon, GiftIcon, TooltipIcon } = BRAND_ICONS[brand]

  const id = useId()
  const [selected, setSelected] = useState(defaultMethodId ?? methods[0]?.id)
  const [isProtected, setIsProtected] = useState(defaultProtected)
  const [tipOpen, setTipOpen] = useState(false)

  return (
    <section className={styles.root} aria-labelledby={`${id}-title`}>
      <div className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>{title}</h2>
        {showShipTo && (
          <div className={styles.shipTo}>
            <span>Ship to:</span>
            <img src="/images/flags/us.svg" alt="United States" className={styles.flag} />
          </div>
        )}
      </div>

      <div className={styles.methods} role="radiogroup" aria-labelledby={`${id}-title`}>
        {methods.map((m) => {
          const isSelected = m.id === selected
          return (
            <label
              key={m.id}
              className={[
                styles.method,
                isSelected && styles.methodSelected,
                m.badge && styles.methodWithBadge,
                m.guarantee && m.guaranteeStyle && styles.methodTagged,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {m.badge && (
                <span
                  className={`${styles.badge} ${TONE_CLASS[m.badge.tone]}`}
                  title={m.badge.text}
                >
                  {m.badge.withGiftIcon && <GiftIcon className={styles.badgeIcon} />}
                  <span className={styles.badgeText}>{m.badge.text}</span>
                </span>
              )}
              <input
                type="radio"
                name={`${id}-method`}
                value={m.id}
                checked={isSelected}
                onChange={() => setSelected(m.id)}
                className={styles.radioInput}
              />
              <span className={styles.radio} aria-hidden="true">
                {isSelected && <CheckmarkIcon className={styles.radioCheck} />}
              </span>
              <span className={styles.methodInfo}>
                <span className={styles.methodName}>{m.name}</span>
                <span className={styles.methodLine}>{m.estimate}</span>
                {m.guarantee && !m.guaranteeStyle && <span className={styles.methodGuarantee}>{m.guarantee}</span>}
                {m.note && <span className={styles.methodLine}>{m.note}</span>}
              </span>
              <span className={styles.methodPrice}>{formatPrice(m.price)}</span>
              {/* As a tag the line gets a row of its own, under the text and the
                  price, so a long guarantee is not squeezed by the price */}
              {m.guarantee && m.guaranteeStyle && (
                <span className={styles.lineTagRow}>
                  <span
                    className={`${styles.lineTag} ${TONE_CLASS[m.guaranteeStyle.tone]}`}
                    title={m.guarantee}
                  >
                    {m.guaranteeStyle.withGiftIcon && <GiftIcon className={styles.badgeIcon} />}
                    <span className={styles.badgeText}>{m.guarantee}</span>
                  </span>
                </span>
              )}
            </label>
          )
        })}
      </div>

      {showProtection && (
        <>
          <div className={styles.protection}>
            <DeliveryBoxIcon className={styles.protectionIcon} />
            <div className={styles.protectionInfo}>
              <div className={styles.protectionTitleRow}>
                <label htmlFor={`${id}-protect`} className={styles.protectionTitle}>
                  Protect my shipment for{' '}
                </label>
                {/* The price and the ? stay together when the title wraps */}
                <span className={styles.keepTogether}>
                  <label htmlFor={`${id}-protect`} className={styles.protectionTitle}>
                    {formatPrice(protectionPrice)}
                  </label>
                  <span className={styles.tipWrap}>
                    <button
                      type="button"
                      className={styles.tipButton}
                      aria-label="About shipment protection"
                      aria-expanded={tipOpen}
                      aria-controls={`${id}-tip`}
                      onClick={() => setTipOpen((o) => !o)}
                      onBlur={() => setTipOpen(false)}
                    >
                      <TooltipIcon className={styles.tipIcon} />
                    </button>
                    <span id={`${id}-tip`} role="tooltip" className={`${styles.tip} ${tipOpen ? styles.tipOpen : ''}`}>
                      If your order arrives damaged, goes missing or is stolen in transit, we&rsquo;ll send a replacement at no cost.
                    </span>
                  </span>
                </span>
              </div>
              <span id={`${id}-protect-desc`} className={styles.protectionDesc}>{protectionDescription}</span>
            </div>
            <input
              id={`${id}-protect`}
              type="checkbox"
              role="switch"
              checked={isProtected}
              onChange={(e) => setIsProtected(e.target.checked)}
              aria-describedby={`${id}-protect-desc`}
              className={styles.switch}
            />
          </div>
        </>
      )}

      <div className={styles.carriers}>
        {CARRIERS.map((c) => (
          <img key={c.alt} src={c.src} alt={c.alt} className={styles.carrierLogo} />
        ))}
      </div>
    </section>
  )
}
