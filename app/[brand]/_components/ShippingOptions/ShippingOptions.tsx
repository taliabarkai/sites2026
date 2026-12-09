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
  /** Shown as "Free" when 0 */
  price: number
  /** Green line under the estimate, e.g. "Christmas delivery guaranteed" */
  guarantee?: string
  /** Extra plain line, e.g. "Tracked shipping" */
  note?: string
}

export const DEFAULT_SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'free',
    name: 'Free Shipping',
    estimate: 'Get it by Mon, Dec 21 - Tue, Dec 22',
    price: 0,
    guarantee: 'CHRISTMAS DELIVERY GUARANTEED',
  },
  {
    id: 'standard',
    name: 'Standard Shipping',
    estimate: 'Get it by Wed, Dec 16 - Thu, Dec 17',
    price: 5,
    guarantee: 'CHRISTMAS DELIVERY GUARANTEED',
    note: 'Tracked shipping',
  },
  {
    id: 'express',
    name: 'Express Shipping',
    estimate: 'Get it by Mon, Dec 14 - Tue, Dec 15',
    price: 15,
    guarantee: 'CHRISTMAS DELIVERY GUARANTEED',
    note: 'Tracked shipping',
  },
]

const CARRIERS = [
  { src: '/images/carriers/usps.svg', alt: 'USPS' },
  { src: '/images/carriers/fedex.svg', alt: 'FedEx' },
  { src: '/images/carriers/dhl.svg', alt: 'DHL' },
]

const formatPrice = (price: number) => (price === 0 ? 'Free' : `$${price}`)

export interface ShippingOptionsProps {
  /** Which brand's icons to use. Defaults to the brand in the URL. */
  brand?: BrandKey
  title?: string
  methods?: ShippingMethod[]
  defaultMethodId?: string
  /** An emoji beside each guarantee line, e.g. "🎄" */
  guaranteeEmoji?: string
  /** Which side of the guarantee text the emoji sits on */
  guaranteeEmojiPosition?: 'before' | 'after'
  /** The shipment-protection card. Off for now. */
  showProtection?: boolean
  protectionPrice?: number
  protectionDescription?: string
  defaultProtected?: boolean
}

/**
 * The checkout's shipping step: ship-to country, one card per shipping method,
 * an optional shipment-protection switch, and the carriers that deliver.
 */
export function ShippingOptions({
  brand: brandProp,
  title = 'Shipping Options',
  methods = DEFAULT_SHIPPING_METHODS,
  defaultMethodId,
  guaranteeEmoji,
  guaranteeEmojiPosition = 'after',
  showProtection = false,
  protectionPrice = 3,
  protectionDescription = 'Covers damage, loss & theft',
  defaultProtected = true,
}: ShippingOptionsProps) {
  const pathname = usePathname()
  const brand = brandProp ?? getBrandFromPathname(pathname)
  const { CheckmarkIcon, DeliveryBoxIcon, TooltipIcon } = BRAND_ICONS[brand]

  const id = useId()
  const [selected, setSelected] = useState(defaultMethodId ?? methods[0]?.id)
  const [isProtected, setIsProtected] = useState(defaultProtected)
  const [tipOpen, setTipOpen] = useState(false)

  return (
    <section className={styles.root} aria-labelledby={`${id}-title`}>
      <div className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>{title}</h2>
        <div className={styles.shipTo}>
          <span>Ship to:</span>
          <img src="/images/flags/us.svg" alt="United States" className={styles.flag} />
        </div>
      </div>

      <div className={styles.methods} role="radiogroup" aria-labelledby={`${id}-title`}>
        {methods.map((m) => {
          const isSelected = m.id === selected
          return (
            <label key={m.id} className={`${styles.method} ${isSelected ? styles.methodSelected : ''}`}>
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
                {m.guarantee && (
                  <span className={styles.methodGuarantee}>
                    {guaranteeEmoji && guaranteeEmojiPosition === 'before' && (
                      <span className={styles.guaranteeEmojiBefore} aria-hidden="true">{guaranteeEmoji}</span>
                    )}
                    {m.guarantee}
                    {guaranteeEmoji && guaranteeEmojiPosition === 'after' && (
                      <span className={styles.guaranteeEmojiAfter} aria-hidden="true">{guaranteeEmoji}</span>
                    )}
                  </span>
                )}
                {m.note && <span className={styles.methodLine}>{m.note}</span>}
              </span>
              <span className={styles.methodPrice}>{formatPrice(m.price)}</span>
            </label>
          )
        })}
      </div>

      {showProtection && (
        <>
          <hr className={styles.divider} />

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
