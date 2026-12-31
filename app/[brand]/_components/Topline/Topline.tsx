'use client'

import Link from 'next/link'
import styles from './Topline.module.css'

export interface ToplineProps {
  promoLeft?: string
  promoCenter?: string
  helpLabel?: string
  trackLabel?: string
  contactLabel?: string
  helpHref?: string
  trackHref?: string
  contactHref?: string
  /**
   * Optional control rendered as the first utility link, before "Need help?".
   * Used by the homepage to toggle the desktop highlights bar during reviews.
   */
  actionLabel?: string
  onAction?: () => void
  /**
   * `promo`: just the centre message, on one row at every width, in the
   * theme's promo colors (--layout-promo-bar-*) — the final flows' promo bar,
   * under the header bar.
   */
  variant?: 'default' | 'promo' | 'sale'
  /**
   * `sale`: the promo bar as a sale — a title line over the offer and its
   * code, in the theme's sale colors (--layout-sale-bar-*). LAL's
   * sticky-preview PDP.
   */
  saleTitle?: string
  saleOffer?: string
  saleCode?: string
}

export function Topline({
  promoLeft = 'Subscribe & Get 10% Off',
  promoCenter = 'Free Shipping on All Orders',
  helpLabel = 'Need help?',
  trackLabel = 'Track My Order',
  contactLabel = 'Contact Us',
  helpHref = '/help',
  trackHref = '/track-order',
  contactHref = '/contact-us',
  actionLabel,
  onAction,
  variant = 'default',
  saleTitle,
  saleOffer,
  saleCode,
}: ToplineProps) {
  if (variant === 'sale') {
    return (
      <div className={`${styles.bar} ${styles.saleBar}`} role="region" aria-label="Announcement">
        <div className={styles.saleInner}>
          <p className={styles.saleTitle}><span aria-hidden="true">✨</span>{saleTitle}</p>
          <p className={styles.saleOffer}>{saleOffer} | Code: <strong className={styles.saleCode}>{saleCode}</strong></p>
        </div>
      </div>
    )
  }
  if (variant === 'promo') {
    return (
      <div className={`${styles.bar} ${styles.promoBar}`} role="region" aria-label="Announcement">
        <div className={styles.promoInner}>
          <p className={styles.center}>{promoCenter}</p>
        </div>
      </div>
    )
  }
  return (
    <div className={styles.bar} role="region" aria-label="Announcement">
      <div className={styles.inner}>
        <p className={styles.promo}>{promoLeft}</p>
        <p className={styles.center}>{promoCenter}</p>
        <div className={styles.utilities}>
          {actionLabel && onAction && (
            <>
              <button
                type="button"
                className={`${styles.utilityLink} ${styles.utilityButton}`}
                onClick={onAction}
              >
                {actionLabel}
              </button>
              <span className={styles.divider} aria-hidden />
            </>
          )}
          <Link href={helpHref} className={styles.utilityLink}>
            {helpLabel}
          </Link>
          <span className={styles.divider} aria-hidden />
          <Link href={trackHref} className={styles.utilityLink}>
            {trackLabel}
          </Link>
          <span className={styles.divider} aria-hidden />
          <Link href={contactHref} className={styles.utilityLink}>
            {contactLabel}
          </Link>
        </div>
      </div>
    </div>
  )
}
