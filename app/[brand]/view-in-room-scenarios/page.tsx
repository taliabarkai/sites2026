'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import QRCode from 'qrcode'
import { getBrandFromPathname } from '../_config/brands'
import styles from './view-in-room-scenarios.module.css'

/**
 * View in Room: every case, as links to the live product pages — a product with live
 * preview (Music Memories, product 1), one without (All of Us Here, product 5), and that
 * product with each error (`/product/5/error/…`: View in Room shows the message). Each
 * link has a QR code on a computer, to open it on a phone.
 */

interface Cta { label: string; path: string }
interface Group { title: string; ctas: Cta[] }

const groups = (b: string): Group[] => [
  { title: 'Product with live preview', ctas: [{ label: 'View prototype', path: `/${b}/product/1` }] },
  { title: 'Product without live preview', ctas: [{ label: 'View prototype', path: `/${b}/product/5` }] },
  {
    title: 'Product with error',
    ctas: [
      { label: 'Phone without AR', path: `/${b}/product/5/error/no-ar` },
      { label: 'Inside an app’s browser', path: `/${b}/product/5/error/in-app` },
      { label: 'Camera not allowed', path: `/${b}/product/5/error/camera` },
      { label: 'Didn’t load', path: `/${b}/product/5/error/load` },
    ],
  },
  {
    // Not in the prototype: how they should look, for the developer
    title: 'Design reference',
    ctas: [
      { label: 'Add to bag in AR', path: `/${b}/view-in-room-ar-mock?case=add-to-bag` },
      { label: 'Add to bag and camera in AR', path: `/${b}/view-in-room-ar-mock?case=add-to-bag-photo` },
      { label: 'Size only in AR', path: `/${b}/view-in-room-ar-mock?case=size-only` },
    ],
  },
]

export default function ViewInRoomScenariosPage() {
  const brand = getBrandFromPathname(usePathname())
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{brand.toUpperCase()} AR</h1>
      {groups(brand).map((g) => (
        <section key={g.title} className={styles.section}>
          <h2 className={styles.sectionTitle}>{g.title}</h2>
          <ul className={styles.list}>
            {g.ctas.map((c) => <CtaRow key={c.path} cta={c} />)}
          </ul>
        </section>
      ))}
    </main>
  )
}

function CtaRow({ cta }: { cta: Cta }) {
  const [code, setCode] = useState<string | null>(null)
  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}${cta.path}`, { margin: 1, width: 160 }).then(setCode).catch(() => setCode(null))
  }, [cta.path])
  return (
    <li className={styles.row}>
      {code ? <img src={code} alt={`QR code: ${cta.label}`} className={styles.qr} /> : <span className={styles.qr} aria-hidden="true" />}
      <a href={cta.path} className={styles.link}>{cta.label}</a>
    </li>
  )
}
