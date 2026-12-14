'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { FULLSCREEN_VERSION_PARAM, FULLSCREEN_VERSIONS, readFullscreenVersion } from '../../_config/demoParams'
import { Dropdown } from './CartSizeToggle'
import styles from './Header.module.css'

/**
 * Demo control for Phase 2: which full-screen personalization the expand
 * arrows open — V1, the steps in a sheet at the bottom, or V2, tabs floating
 * on the necklace (`?fs=v2`).
 */
export function FullscreenVersionToggle({ className }: { className?: string }) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const version      = readFullscreenVersion(searchParams)

  /** Rewrites only this key; anything else on the URL survives. */
  const select = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set(FULLSCREEN_VERSION_PARAM, value)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <Dropdown label={`Full screen: ${version.toUpperCase()}`} title="Full screen" className={className}>
      {close => (
        <div className={`${styles.scenarioRow} ${styles.scenarioList}`}>
          {FULLSCREEN_VERSIONS.map(m => (
            <button key={m.value} type="button" aria-pressed={version === m.value} onClick={() => { select(m.value); close() }}>
              {m.label}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  )
}
