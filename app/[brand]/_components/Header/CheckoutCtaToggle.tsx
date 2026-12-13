'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CHECKOUT_CTA_PARAM, CHECKOUT_CTA_VARIANTS, readCheckoutCtaVariant } from '../../_config/demoParams'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

/**
 * Demo control for the bag page's extra desktop Continue to Checkout
 * (`?checkoutcta=v2`, see CHECKOUT_CTA_VARIANTS). Desktop only: mobile keeps
 * its sticky bar in both versions.
 */
export function CheckoutCtaToggle({ className }: { className?: string }) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const current      = readCheckoutCtaVariant(searchParams)

  /** Rewrites only this key; anything else on the URL survives. */
  const select = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(CHECKOUT_CTA_PARAM, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <Dropdown label={`Checkout CTA: ${current.toUpperCase()}`} title="Desktop checkout button" className={className}>
      {close => (
        <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
          {CHECKOUT_CTA_VARIANTS.map(v => (
            <button key={v.value} type="button" aria-pressed={v.value === current} onClick={() => { select(v.value); close() }}>
              {v.label}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  )
}
