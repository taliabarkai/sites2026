'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CART_MESSAGING_PARAM, CART_MESSAGING_FORMATS, readCartMessaging } from '../../_config/demoParams'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

/**
 * Demo control for the bag page's messaging slot above My Bag
 * (`?cartmsg=text`, see CART_MESSAGING_FORMATS): none, a campaign image, or
 * text on a background color. On mobile and desktop.
 */
export function CartMessagingToggle({ className }: { className?: string }) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const current      = readCartMessaging(searchParams)

  /** Rewrites only this key; anything else on the URL survives. */
  const select = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(CART_MESSAGING_PARAM, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <Dropdown label={`Messaging: ${CART_MESSAGING_FORMATS.find(f => f.value === current)!.label}`} title="Messaging format" className={className}>
      {close => (
        <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
          {CART_MESSAGING_FORMATS.map(v => (
            <button key={v.value} type="button" aria-pressed={v.value === current} onClick={() => { select(v.value); close() }}>
              {v.label}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  )
}
