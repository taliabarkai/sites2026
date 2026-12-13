'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { STICKY_TOTAL_PARAM, STICKY_TOTAL_OPTIONS, readStickyTotal } from '../../_config/demoParams'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

/**
 * Demo control for the bag page's mobile sticky bar (`?stickytotal=show`, see
 * STICKY_TOTAL_OPTIONS): the Order Total line above the button, or not.
 * Mobile only, where the bar is the button alone by default.
 */
export function StickyTotalToggle({ className }: { className?: string }) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const current      = readStickyTotal(searchParams)

  /** Rewrites only this key; anything else on the URL survives. */
  const select = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(STICKY_TOTAL_PARAM, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <Dropdown label={`Sticky total: ${STICKY_TOTAL_OPTIONS.find(o => o.value === current)!.label}`} title="Order Total in the sticky bar" className={className}>
      {close => (
        <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
          {STICKY_TOTAL_OPTIONS.map(v => (
            <button key={v.value} type="button" aria-pressed={v.value === current} onClick={() => { select(v.value); close() }}>
              {v.label}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  )
}
