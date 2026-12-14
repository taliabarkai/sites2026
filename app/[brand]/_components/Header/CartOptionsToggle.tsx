'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  CHECKOUT_CTA_PARAM, CHECKOUT_CTA_VARIANTS, readCheckoutCtaVariant,
  MOBILE_CTA_PARAM, MOBILE_CTA_LOCATIONS, readMobileCta,
  STICKY_TOTAL_PARAM, STICKY_TOTAL_OPTIONS, readStickyTotal,
  CTA_REMINDER_PARAM, CTA_REMINDER_OPTIONS, readCtaReminder,
  CART_MESSAGING_PARAM, CART_MESSAGING_FORMATS, readCartMessaging,
  CART_MESSAGING_POSITION_PARAM, CART_MESSAGING_POSITIONS, readCartMessagingPosition,
  CART_MESSAGING_LOCATION_PARAM, CART_MESSAGING_LOCATIONS, readCartMessagingLocation,
} from '../../_config/demoParams'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

type Option = { readonly value: string; readonly label: string }

/**
 * The bag page's demo settings in one dropdown: the checkout button (desktop
 * and mobile), the Order Total and reminder by it, and the messaging slot.
 * Each setting is a row of choices; the panel stays open, so several can be
 * set in one go. Settings that only change one layout show only there.
 * All of it lives in the URL, and each choice rewrites only its own key.
 */
export function CartOptionsToggle({ className }: { className?: string }) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()

  const select = (param: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(param, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const settings: {
    label: string
    param: string
    options: readonly Option[]
    current: string
    only?: 'desktop' | 'mobile'
    stacked?: boolean
  }[] = [
    { label: 'Checkout CTA', param: CHECKOUT_CTA_PARAM, options: CHECKOUT_CTA_VARIANTS, current: readCheckoutCtaVariant(searchParams), only: 'desktop', stacked: true },
    { label: 'Checkout CTA', param: MOBILE_CTA_PARAM, options: MOBILE_CTA_LOCATIONS, current: readMobileCta(searchParams), only: 'mobile' },
    { label: 'Order Total by the CTA', param: STICKY_TOTAL_PARAM, options: STICKY_TOTAL_OPTIONS, current: readStickyTotal(searchParams), only: 'mobile' },
    { label: 'Checkout reminder', param: CTA_REMINDER_PARAM, options: CTA_REMINDER_OPTIONS, current: readCtaReminder(searchParams) },
    { label: 'Messaging', param: CART_MESSAGING_PARAM, options: CART_MESSAGING_FORMATS, current: readCartMessaging(searchParams) },
    { label: 'Messaging width', param: CART_MESSAGING_POSITION_PARAM, options: CART_MESSAGING_POSITIONS, current: readCartMessagingPosition(searchParams), only: 'desktop' },
    // Desktop's Left Column sits beside the top row, so above/below My Bag
    // only applies there to Full Width; mobile always has it
    { label: 'Messaging location', param: CART_MESSAGING_LOCATION_PARAM, options: CART_MESSAGING_LOCATIONS, current: readCartMessagingLocation(searchParams), ...(readCartMessagingPosition(searchParams) === 'left' ? { only: 'mobile' as const } : {}) },
  ]

  return (
    <Dropdown label="Cart options" title="Cart page options" className={className}>
      {() => (
        <div className={styles.cartOptions}>
          {settings.map(s => (
            <div
              key={s.param}
              className={`${styles.cartOptionsGroup} ${s.only === 'desktop' ? styles.desktopOnlyControl : s.only === 'mobile' ? styles.mobileOnlyControl : ''}`}
              role="group"
              aria-label={s.label}
            >
              <span className={styles.scenarioLabel}>{s.label}</span>
              <div className={`${styles.scenarioRow} ${s.stacked ? styles.scenarioList : ''}`}>
                {s.options.map(o => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={o.value === s.current}
                    onClick={() => select(s.param, o.value)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Dropdown>
  )
}
