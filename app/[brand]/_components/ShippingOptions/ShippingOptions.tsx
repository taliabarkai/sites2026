'use client'

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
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
  /** The brand's gift icon before the plain green line (V2 puts it here, not on the badge) */
  guaranteeWithGiftIcon?: boolean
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

/**
 * The recommended Christmas design (V1 on /[brand]/shipping-options): both
 * methods arrive in time, so both carry the light "Arrives by Christmas"
 * badge with the gift icon, in the theme's own dark green. No line below.
 */
const ARRIVES_BY_CHRISTMAS: ShippingBadge = { text: 'Arrives by Christmas', tone: 'subtle', withGiftIcon: true }

export const DEFAULT_SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'free',
    name: 'Free Shipping',
    estimate: 'Get it by Tue, Dec 22 - Wed, Dec 23',
    price: 0,
    badge: ARRIVES_BY_CHRISTMAS,
  },
  {
    id: 'express',
    name: 'Express Shipping',
    estimate: 'Get it by Thu, Dec 17 - Fri, Dec 18',
    price: 14.95,
    badge: ARRIVES_BY_CHRISTMAS,
  },
  {
    id: 'urgent',
    name: 'Urgent Shipping',
    estimate: 'Get it by Tue, Dec 15 - Wed, Dec 16',
    price: 29.95,
    badge: ARRIVES_BY_CHRISTMAS,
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
  /**
   * "Ship to:" and the country's flag beside the title. 'mobile' shows it
   * below 1024px only, where the bag page is a single column.
   */
  showShipTo?: boolean | 'mobile'
  /**
   * The method cards stacked with no gap, sharing one border between them,
   * as one list with rounded outer corners only. Separate cards by default.
   */
  joined?: boolean
  methods?: ShippingMethod[]
  defaultMethodId?: string
  /**
   * The chosen method, when the page keeps it (e.g. the cart, whose total
   * depends on it). Leave out to let the component keep it itself.
   */
  selectedMethodId?: string
  onMethodChange?: (id: string) => void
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
  joined = false,
  methods = DEFAULT_SHIPPING_METHODS,
  defaultMethodId,
  selectedMethodId,
  onMethodChange,
  showProtection = true,
  protectionPrice = 3,
  protectionDescription = 'Covers damage, loss & theft',
  defaultProtected = true,
}: ShippingOptionsProps) {
  const pathname = usePathname()
  const brand = brandProp ?? getBrandFromPathname(pathname)
  const { CheckmarkIcon, DeliveryBoxIcon, GiftIcon, TooltipIcon } = BRAND_ICONS[brand]

  const id = useId()
  const [ownSelected, setOwnSelected] = useState(defaultMethodId ?? methods[0]?.id)
  const selected = selectedMethodId ?? ownSelected
  const setSelected = (methodId: string) => {
    setOwnSelected(methodId)
    onMethodChange?.(methodId)
  }
  const [isProtected, setIsProtected] = useState(defaultProtected)
  const [tipOpen, setTipOpen] = useState(false)

  // The badge floats in the card's corner over the regular padding. Only where
  // it would run into a method's name (a long badge, a narrow card) do the
  // cards start lower — all of them, so they stay alike. Measured, since it
  // depends on the brand's fonts.
  const methodsRef = useRef<HTMLDivElement>(null)
  const [crowded, setCrowded] = useState(false)
  // The tallest badge, so a card can start below one that wrapped
  const [badgeHeight, setBadgeHeight] = useState(0)
  useLayoutEffect(() => {
    const root = methodsRef.current
    if (!root) return
    const measure = () => {
      let next = false
      let tallest = 0
      root.querySelectorAll<HTMLElement>('[data-method-id]').forEach((card) => {
        const badge = card.querySelector<HTMLElement>('[data-badge]')
        const name = card.querySelector<HTMLElement>('[data-method-name]')
        if (!badge || !name) return
        tallest = Math.max(tallest, badge.offsetHeight)
        const style = getComputedStyle(card)
        const gap = parseFloat(style.columnGap) || 0
        const badgeLeft = badge.getBoundingClientRect().left
        // Text, not boxes: a box spans the whole column
        const textRight = (el: Element) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          return range.getBoundingClientRect().right
        }
        // Beside the name: the badge runs into it
        if (badgeLeft < textRight(name) + gap) next = true
        // A badge that wrapped may reach down to the date line. Where that
        // line would sit with the regular padding, whatever the card has now
        const line = card.querySelector<HTMLElement>('[data-method-line]')
        if (line) {
          const lineTop =
            line.getBoundingClientRect().top -
            card.getBoundingClientRect().top -
            parseFloat(style.paddingTop) +
            parseFloat(style.paddingBottom)
          if (badge.offsetHeight > lineTop && badgeLeft < textRight(line) + gap) next = true
        }
      })
      setCrowded(next)
      setBadgeHeight(tallest)
    }
    measure()
    // Again once the brand's fonts are in, since they change the name's width
    document.fonts?.ready.then(measure)
    // The cards, and each badge and name: a new font size changes the badge
    // without changing the cards' width
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    root.querySelectorAll('[data-badge], [data-method-name]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
    // The chosen name is bold, so a change of choice can change its width
  }, [methods, selected])

  return (
    <section className={styles.root} aria-labelledby={`${id}-title`}>
      <div className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>{title}</h2>
        {showShipTo && (
          <div className={`${styles.shipTo} ${showShipTo === 'mobile' ? styles.shipToMobileOnly : ''}`}>
            <span>Ship to:</span>
            <img src="/images/flags/us.svg" alt="United States" className={styles.flag} />
          </div>
        )}
      </div>

      <div
        ref={methodsRef}
        className={`${styles.methods} ${joined ? styles.methodsJoined : ''}`}
        role="radiogroup"
        aria-labelledby={`${id}-title`}
        style={badgeHeight ? ({ '--shipping-badge-height': `${badgeHeight}px` } as CSSProperties) : undefined}
      >
        {methods.map((m) => {
          const isSelected = m.id === selected
          return (
            <label
              key={m.id}
              data-method-id={m.id}
              className={[
                styles.method,
                isSelected && styles.methodSelected,
                m.badge && (crowded ? styles.methodWithBadge : styles.methodBadgeFloat),
                m.guarantee && m.guaranteeStyle && styles.methodTagged,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {m.badge && (
                <span
                  data-badge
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
                <span data-method-name className={styles.methodName}>
                  {m.name}
                </span>
                <span data-method-line className={styles.methodLine}>
                  {m.estimate}
                </span>
                {m.guarantee && !m.guaranteeStyle && (
                  <span className={styles.methodGuarantee}>
                    {m.guaranteeWithGiftIcon && <GiftIcon className={styles.badgeIcon} />}
                    <span>{m.guarantee}</span>
                  </span>
                )}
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
