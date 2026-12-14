'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import QRCode from 'qrcode'
import { Modal } from '../Modal'
import styles from './ViewInRoom.module.css'

interface ViewInRoomQrProps {
  open: boolean
  onClose: () => void
  /** The phone link: this product page, the shopper's choices, and View in Room. */
  url: string
  closeIcon: ReactNode
  /** Final (v2) finds the wall by itself: no floor line to mark, and the phone opens on the View in Room tip */
  version?: 'v1' | 'v2'
}

const STEPS = {
  v1: ['Scan the code with your phone camera', 'Point your phone at the wall', 'Mark where the wall meets the floor'],
  v2: ['Scan the code with your phone camera', 'Tap OK on your phone', 'Stand 3–6 feet from the wall and point your phone at it'],
}

/**
 * View in Room on a computer: there's no AR on desktop, so a QR code opens this
 * product on the shopper's phone with their song, size and frame filled in.
 */
export function ViewInRoomQr({ open, onClose, url, closeIcon, version = 'v1' }: ViewInRoomQrProps) {
  const [code, setCode] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    QRCode.toDataURL(url, { margin: 1, width: 400, errorCorrectionLevel: 'M' })
      .then((d) => { if (!cancelled) setCode(d) })
      .catch(() => { if (!cancelled) setCode(null) })
    return () => { cancelled = true }
  }, [open, url])

  return (
    <Modal open={open} onClose={onClose} labelledBy="vir-qr-title" closeIcon={closeIcon} centered className={styles.qrModal}>
      <div className={styles.qr}>
        {code ? <img className={styles.qrCode} src={code} alt="QR code that opens View in Room on your phone" /> : <span className={styles.qrCode} aria-hidden="true" />}
        <div>
          <h2 id="vir-qr-title" className={styles.qrTitle}>View in Room</h2>
          <p className={styles.qrText}>See your canvas on your own wall, at its real size.</p>
          <ol className={styles.qrSteps}>
            {STEPS[version].map((s) => <li key={s}>{s}</li>)}
          </ol>
        </div>
      </div>
    </Modal>
  )
}
