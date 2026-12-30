'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import QRCode from 'qrcode'
import { getBrandFromPathname } from '../_config/brands'
import styles from './view-in-room-scenarios.module.css'

/**
 * View in Room: every case, as links to the live product pages — Music Memories
 * (product 1, live preview) and All of Us Here (product 5, no live preview) — with a
 * QR code each, to open them on a phone. The error links (`/product/5/error/…`) show
 * the message when View in Room is tapped. The cases not built yet are listed at the end.
 */

interface Case { title: string; text: string; path: string }
interface Group { title: string; text: string; cases: Case[] }

const groups = (b: string): Group[] => [
  {
    title: 'Live preview · Music Memories (product 1)',
    text: 'The material can change in AR. On a phone, these links open the Before you start tip by itself; its OK opens AR.',
    cases: [
      { title: 'Canvas', text: 'Material, size and frame color in AR (frame colors are Canvas’s).', path: `/${b}/product/1?vir=1&frame=canvas&color=black&size=18x24` },
      { title: 'Metal', text: 'Material and size in AR; no frame color row.', path: `/${b}/product/1?vir=1&frame=metal&size=18x24` },
      { title: 'Acrylic', text: 'Material and size in AR; no frame color row.', path: `/${b}/product/1?vir=1&frame=acrylic&size=18x24` },
      { title: 'On a computer', text: 'Tap View in Room: a QR code opens the same design on the phone, where the tip opens by itself.', path: `/${b}/product/1` },
    ],
  },
  {
    title: 'No live preview · All of Us Here (product 5)',
    text: 'No material choice in AR: the SKU sets it. The sample art hangs in the frame color picked on the page.',
    cases: [
      { title: 'Walnut frame', text: 'Size in AR.', path: `/${b}/product/5?vir=1&frame=walnut&size=M` },
      { title: 'Black frame', text: 'Size in AR. (The frame color that didn’t open on iPhone before the fix.)', path: `/${b}/product/5?vir=1&frame=black&size=M` },
      { title: 'On a computer', text: 'Tap View in Room: a QR code opens it on the phone with the size and frame picked.', path: `/${b}/product/5` },
    ],
  },
  {
    title: 'When AR can’t open · product 5',
    text: 'Each link is product 5 as usual: tap View in Room (in the gallery or beside Choose size) to see the message. On a computer too.',
    cases: [
      { title: 'Phone without AR', text: 'An older phone, or a tablet without AR.', path: `/${b}/product/5/error/no-ar` },
      { title: 'Inside an app’s browser', text: 'Instagram, Facebook, Gmail and others. Says Safari on iPhone, Chrome on Android. Copy link copies the page.', path: `/${b}/product/5/error/in-app` },
      { title: 'Camera not allowed', text: 'The shopper said no to the camera, or turned it off for the browser.', path: `/${b}/product/5/error/camera` },
      { title: 'Didn’t load', text: 'No connection, or the 3D viewer failed to load.', path: `/${b}/product/5/error/load` },
      { title: 'No wall found', text: 'Android, in AR: no wall after about 15 seconds. (In AR it will show over the camera.)', path: `/${b}/product/5/error/no-wall` },
    ],
  },
]

const COMING = [
  'Product 5: frame color in AR as well as size (still no material).',
  'A SKU with one frame color: size only in AR.',
  'The View in Room button shows for every material, in the gallery and the item editor, only once AR can open.',
  'The error messages on their own, when the problem really happens (the links above force them).',
  'Add to cart in AR: Android, under the controls. iPhone only through Apple’s banner, which doesn’t show today.',
  'A photo of the AR view: Android, a Take photo button (needs testing). iPhone already has Apple’s own shutter.',
  'Android, after AR closes: the item editor shows the choices made in AR.',
  'From the QR code: the desktop page updates after AR on the phone (waiting on the Vercel store).',
]

export default function ViewInRoomScenariosPage() {
  const brand = getBrandFromPathname(usePathname())
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>View in Room · every case</h1>
        <p className={styles.note}>Links to the live product pages. Scan a code to open that case on your phone.</p>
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

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Coming next</h2>
        <ul className={styles.coming}>
          {COMING.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </section>
    </main>
  )
}

function CaseRow({ item }: { item: Case }) {
  const [url, setUrl] = useState(item.path)
  const [code, setCode] = useState<string | null>(null)
  useEffect(() => {
    const full = `${window.location.origin}${item.path}`
    setUrl(full)
    QRCode.toDataURL(full, { margin: 1, width: 160 }).then(setCode).catch(() => setCode(null))
  }, [item.path])
  return (
    <li className={styles.row}>
      {code ? <img src={code} alt={`QR code: ${item.title}`} className={styles.qr} /> : <span className={styles.qr} aria-hidden="true" />}
      <div className={styles.rowText}>
        <h3 className={styles.rowTitle}>{item.title}</h3>
        <p className={styles.rowNote}>{item.text}</p>
        <a href={item.path} className={styles.link}>{url.replace(/^https?:\/\//, '')}</a>
      </div>
    </li>
  )
}
