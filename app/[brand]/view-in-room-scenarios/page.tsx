'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import QRCode from 'qrcode'
import { getBrandFromPathname } from '../_config/brands'
import styles from './view-in-room-scenarios.module.css'

/**
 * View in Room: every case, as links to the live product pages — a product with live
 * preview (Music Memories, product 1) and a regular product (All of Us Here, product 5) — with a
 * QR code each, to open them on a phone. The error links (`/product/5/error/…`) show
 * the message when View in Room is tapped.
 */

interface Case { title: string; text: string; path: string }
interface Group { title: string; text: string; cases: Case[] }

const groups = (b: string): Group[] => [
  {
    title: 'Product with live preview · Music Memories',
    text: 'In AR: the material, the size and, for Canvas, the frame color. On a computer, View in Room shows a QR code to the phone.',
    cases: [
      { title: 'Music Memories', text: 'Change the material on the page to see each version in AR.', path: `/${b}/product/1` },
    ],
  },
  {
    title: 'Regular product · All of Us Here',
    text: 'No live preview. In AR: the size and the frame color, not the frame type (the SKU sets it). The sample art hangs in the frame color picked.',
    cases: [
      { title: 'All of Us Here', text: 'Pick a frame color on the page or in AR.', path: `/${b}/product/5` },
    ],
  },
  {
    title: 'When AR can’t open · regular product',
    text: 'Each link is the regular product as usual: tap View in Room (in the gallery or beside Choose size) to see the message. On a computer too.',
    cases: [
      { title: 'Phone without AR', text: 'An older phone, or a tablet without AR.', path: `/${b}/product/5/error/no-ar` },
      { title: 'Inside an app’s browser', text: 'Instagram, Facebook, Gmail and others. Says Safari on iPhone, Chrome on Android. Copy link copies the page.', path: `/${b}/product/5/error/in-app` },
      { title: 'Camera not allowed', text: 'The shopper said no to the camera, or turned it off for the browser.', path: `/${b}/product/5/error/camera` },
      { title: 'Didn’t load', text: 'No connection, or the 3D viewer failed to load.', path: `/${b}/product/5/error/load` },
      { title: 'No wall found', text: 'Android, in AR: no wall after about 15 seconds. (In AR it will show over the camera.)', path: `/${b}/product/5/error/no-wall` },
    ],
  },
]

export default function ViewInRoomScenariosPage() {
  const brand = getBrandFromPathname(usePathname())
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>View in Room · every case</h1>
        <p className={styles.note}>Links to the live product pages. On a computer, scan a code to open that case on your phone.</p>
      </header>

      {groups(brand).map((g) => (
        <section key={g.title} className={styles.section}>
          <h2 className={styles.sectionTitle}>{g.title}</h2>
          <p className={styles.note}>{g.text}</p>
          <ul className={styles.list}>
            {g.cases.map((c) => <CaseRow key={c.path} item={c} />)}
          </ul>
        </section>
      ))}
    </main>
  )
}

function CaseRow({ item }: { item: Case }) {
  const [code, setCode] = useState<string | null>(null)
  useEffect(() => {
    const full = `${window.location.origin}${item.path}`
    QRCode.toDataURL(full, { margin: 1, width: 160 }).then(setCode).catch(() => setCode(null))
  }, [item.path])
  return (
    <li className={styles.row}>
      {code ? <img src={code} alt={`QR code: ${item.title}`} className={styles.qr} /> : <span className={styles.qr} aria-hidden="true" />}
      <div className={styles.rowText}>
        <h3 className={styles.rowTitle}>{item.title}</h3>
        <p className={styles.rowNote}>{item.text}</p>
        <a href={item.path} className={styles.link}>View prototype</a>
      </div>
    </li>
  )
}
