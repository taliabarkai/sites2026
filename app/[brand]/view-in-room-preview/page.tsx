'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { getBrandFromPathname } from '../_config/brands'
import styles from './view-in-room-preview.module.css'

/**
 * Design preview: the mobile View in Room "Before you start" pop-up (Final, `?ar=v2`)
 * inside a phone-sized frame, so it can be reviewed on a desktop browser.
 * The frame is the real product page at phone width: `vir=1` opens the panel,
 * `virtip=1` opens the pop-up.
 */
const PHONES = [
  { label: 'iPhone 13 / 14 (390)', width: 390, height: 844 },
  { label: 'iPhone SE (375)',      width: 375, height: 667 },
  { label: 'iPhone Pro Max (430)', width: 430, height: 932 },
]

export default function ViewInRoomPreviewPage() {
  const brand = getBrandFromPathname(usePathname())
  const [phone, setPhone] = useState(PHONES[0])
  const [reload, setReload] = useState(0)
  const src = `/${brand}/product/1?ar=v2&vir=1&virtip=1`

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>View in Room · Before you start</h1>
      <p className={styles.note}>The mobile pop-up at phone width. Changes to the code show here after a reload.</p>
      <div className={styles.controls}>
        {PHONES.map((p) => (
          <button key={p.width} type="button" aria-pressed={p.width === phone.width} className={styles.chip} onClick={() => setPhone(p)}>
            {p.label}
          </button>
        ))}
        <button type="button" className={styles.chip} onClick={() => setReload((n) => n + 1)}>Reload</button>
      </div>
      <div className={styles.phone} style={{ width: phone.width, height: phone.height }}>
        <iframe key={`${phone.width}-${reload}`} title="Before you start pop-up, mobile" src={src} className={styles.frame} />
      </div>
    </main>
  )
}
