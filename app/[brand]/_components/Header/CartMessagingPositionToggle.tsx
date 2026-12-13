'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CART_MESSAGING_POSITION_PARAM, CART_MESSAGING_POSITIONS, readCartMessagingPosition } from '../../_config/demoParams'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

/**
 * Demo control for where the bag page's messaging slot sits
 * (`?cartmsgpos=full`, see CART_MESSAGING_POSITIONS): under the My Bag title
 * in the bag's column, or above My Bag across both columns.
 */
export function CartMessagingPositionToggle({ className }: { className?: string }) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const current      = readCartMessagingPosition(searchParams)

  /** Rewrites only this key; anything else on the URL survives. */
  const select = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(CART_MESSAGING_POSITION_PARAM, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <Dropdown label={`Messaging width: ${CART_MESSAGING_POSITIONS.find(p => p.value === current)!.label}`} title="Where the messaging sits" className={className}>
      {close => (
        <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
          {CART_MESSAGING_POSITIONS.map(v => (
            <button key={v.value} type="button" aria-pressed={v.value === current} onClick={() => { select(v.value); close() }}>
              {v.label}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  )
}
