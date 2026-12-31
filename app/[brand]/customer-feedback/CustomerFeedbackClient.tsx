'use client'

import { useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Header } from '../_components/Header'
import { Footer } from '../_components/Footer'
import { Button } from '../_components/Button'
import { BestSellersCarousel } from '../_components/BestSellersCarousel'
import { ShareTheLove } from '../_components/ShareTheLove'
import { getBrandFromPathname, getBrandMeta } from '../_config/brands'
import type { BrandKey } from '../_config/brands'
import { prefixFooterColumns, prefixNavLinks, withBrandPrefix } from '../_config/brandPaths'
import {
  DEFAULT_FOOTER_COLUMNS,
  DEFAULT_NAV_LINKS,
  DEFAULT_TOPLINE,
  FEEDBACK_OFFER_IMAGE,
  FEEDBACK_SUCCESS_TITLE,
  SHARE_THE_LOVE_IMAGE,
  TRUSTPILOT,
} from '../_config/siteContent'
import { getBrandProducts } from '../../../data/products/getBrandProducts'
import * as oalIcons from '@/src/components/icons/oal'
import * as mnnIcons from '@/src/components/icons/mnn'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons  from '@/src/components/icons/ib'
import {
  parseReview,
  parseSuccessVersion,
  type FeedbackReview,
  type FeedbackSuccessVersion,
} from './successVersion'
import styles from './customer-feedback.module.css'

// Brand-scoped icons — resolved at runtime per the icon rules (never hardcode a brand).
const BRAND_ICONS = {
  oal: oalIcons, mnn: mnnIcons, tgr: tgrIcons, lal: lalIcons, ib: ibIcons,
} as const

/** Recommendation scale in step 2 — the standard 0–10 NPS range. */
const SCORES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

// ─── Field error ──────────────────────────────────────────────────────────────

interface FieldErrorProps {
  /** Referenced by the field's aria-describedby. */
  id: string
  children: ReactNode
  /** Announce straight away — for errors that appear without a submit. */
  announce?: boolean
}

function FieldError({ id, children, announce = false }: FieldErrorProps) {
  return (
    <p id={id} className={styles.fieldError} role={announce ? 'alert' : undefined}>
      {children}
    </p>
  )
}

// ─── Star rating input ────────────────────────────────────────────────────────

interface StarInputProps {
  /** Current rating, 0 = not yet rated. */
  value: number
  onChange: (value: number) => void
  /** Labels the group for assistive tech — points at the visible label. */
  labelledBy: string
  StarIcon: React.ComponentType<{ size?: number }>
  /** Id of the error message — set only while the field is in error. */
  errorId?: string
}

/**
 * Five clickable stars behaving like a radiogroup: click or arrow-key to rate.
 * Hovering previews the rating so the whole row reads as one control.
 */
function StarInput({ value, onChange, labelledBy, StarIcon, errorId }: StarInputProps) {
  const [hovered, setHovered] = useState(0)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const shown = hovered || value

  // The chosen star is the single tab stop, or the first one while unrated.
  const activeIndex = Math.max(0, value - 1)

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, star: number) {
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = star === 5 ? 1 : star + 1
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = star === 1 ? 5 : star - 1
    else if (event.key === 'Home') next = 1
    else if (event.key === 'End') next = 5

    if (next === null) return
    event.preventDefault()
    onChange(next)
    refs.current[next - 1]?.focus()
  }

  return (
    <div
      className={styles.stars}
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={errorId}
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          ref={(node) => { refs.current[star - 1] = node }}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
          tabIndex={star - 1 === activeIndex ? 0 : -1}
          className={`${styles.star} ${star <= shown ? styles.starOn : ''}`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onKeyDown={(event) => handleKeyDown(event, star)}
        >
          <StarIcon size={24} />
        </button>
      ))}
    </div>
  )
}

// ─── Yes / No segmented control ───────────────────────────────────────────────

interface YesNoProps {
  value: 'yes' | 'no' | null
  onChange: (value: 'yes' | 'no') => void
  labelledBy: string
  /** Id of the error message — set only while the field is in error. */
  errorId?: string
}

function YesNo({ value, onChange, labelledBy, errorId }: YesNoProps) {
  return (
    <div
      className={styles.yesNo}
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={errorId}
    >
      {(['yes', 'no'] as const).map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          tabIndex={value === option || (value === null && option === 'yes') ? 0 : -1}
          className={`${styles.choice} ${styles.yesNoBtn} ${value === option ? styles.choiceSelected : ''} ${errorId ? styles.fieldInvalid : ''}`}
          onClick={() => onChange(option)}
        >
          {option === 'yes' ? 'Yes' : 'No'}
        </button>
      ))}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

/** A photo the shopper attached — `url` is an object URL for the preview. */
interface UploadedPhoto {
  name: string
  url: string
}

/** Per-product answers in step 1. */
interface ProductFeedback {
  rating: number
  recommend: 'yes' | 'no' | null
  review: string
  photos: UploadedPhoto[]
  /** Consent to reuse the uploaded photos on site and in marketing. */
  photoConsent: boolean
}

const EMPTY_FEEDBACK: ProductFeedback = {
  rating: 0,
  recommend: null,
  review: '',
  photos: [],
  photoConsent: false,
}

/** Most photos a shopper can attach per product. */
const MAX_PHOTOS = 3

const REVIEW_PLACEHOLDER = 'What did you love? What could be better?'

/**
 * Thank-you reward shown on the success screen — percent off the next order,
 * per brand.
 */
const DISCOUNT_PERCENT: Record<BrandKey, number> = {
  oal: 20,
  tgr: 25,
  lal: 30,
  ib:  15,
  mnn: 15,
}

/** Brands whose thank-you code isn't the default `THANKU{percent}`. */
const DISCOUNT_CODE: Partial<Record<BrandKey, string>> = {
  oal: 'THANKYOUOAK20HGTFY',
  mnn: 'TY15FF22',
}

/**
 * V3 copy, per brand. Positive review: `intro` replaces the default line under
 * the title, then the Trustpilot image (or `banner`), then `outro`. Negative
 * review: only `negative` — the discount, code and validity, with no image and
 * nothing about Trustpilot, sharing or winning. Brands without one keep the
 * default intro and nothing under the image.
 */
interface ReviewPromo {
  intro: (percent: number, code: string) => ReactNode
  outro: (percent: number, code: string) => ReactNode
  /** Replaces the default linked image, e.g. live copy beside a photo (MNN). */
  banner?: (image: string | null) => ReactNode
  negative: (percent: number, code: string) => ReactNode
}

/** Preview toggle segments for the review outcome (bottom-right on the success screen). */
const REVIEW_OPTIONS: { value: FeedbackReview; label: string; description: string }[] = [
  { value: 'positive', label: 'Positive Review', description: 'Preview the success screen after a positive review' },
  { value: 'negative', label: 'Negative Review', description: 'Preview the success screen after a negative review' },
]

const REVIEW_PROMO: Partial<Record<BrandKey, ReviewPromo>> = {
  oal: {
    intro: () => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          We want you to share your experience with Oak &amp; Luna with everyone.
        </p>
        <p className={styles.successIntro}>
          <a href={TRUSTPILOT.reviewUrl} className={styles.successLink}>Click here</a>
        </p>
      </div>
    ),
    outro: (percent, code) => (
      <>
        <hr className={styles.promoDivider} />
        <div className={styles.promoGroup}>
          <p className={styles.promoHeadline}>Share The Love</p>
          <p className={styles.successIntro}>
            Enjoy your <strong className={styles.promoCode}>{percent}% discount</strong> on all
            jewelry with promotional code{' '}
            <strong className={styles.promoCode}>{code}</strong>
          </p>
        </div>
        <ul className={`${styles.promoList} ${styles.promoListCompact}`}>
          <li>Full Name needed for Oak &amp; Luna to contact free necklace winners</li>
          <li>Coupon is valid for 14 days</li>
          <li>3 randomly selected winners will be chosen from all eligible reviews</li>
        </ul>
      </>
    ),
    negative: (percent, code) => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          Enjoy your <strong className={styles.promoCode}>{percent}% discount</strong> on all
          jewelry with promotional code{' '}
          <strong className={styles.promoCode}>{code}</strong>
        </p>
        <p className={styles.hint}>Coupon is valid for 14 days</p>
      </div>
    ),
  },
  mnn: {
    intro: () => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>We want you to share your experience with MYKA with everyone.</p>
        <p className={styles.successIntro}>
          <a href={TRUSTPILOT.reviewUrl} className={styles.successLink}>Click here</a>
        </p>
      </div>
    ),
    // The photo carries no copy, so "Enter to Win" is live text beside it:
    // side by side from 768px, stacked (copy, then photo) on mobile
    banner: (image) => (
      <div className={styles.splitBanner}>
        <div className={styles.splitBannerPanel}>
          <p className={styles.promoHeadline}>Enter to Win!</p>
          <p className={styles.successIntro}>A free necklace is less than two minutes away from you</p>
          <Button href={TRUSTPILOT.reviewUrl} variant="primary">Post Your Review</Button>
        </div>
        {image && (
          // Mouse shortcut only — the button above is the accessible link
          <a href={TRUSTPILOT.reviewUrl} className={styles.splitBannerImage} tabIndex={-1} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" />
          </a>
        )}
      </div>
    ),
    outro: (percent, code) => (
      <>
        <hr className={styles.promoDivider} />
        <div className={styles.promoGroup}>
          <p className={styles.promoHeadline}>Share The Love</p>
          <p className={styles.successIntro}>
            Enjoy your {percent}% discount on all jewelry with promotional code{' '}
            <span className={styles.promoCodePlain}>{code}</span>
          </p>
        </div>
        <ul className={`${styles.promoList} ${styles.promoListCompact}`}>
          <li>Full Name needed for MYKA to contact free necklace winners</li>
          <li>Coupon is valid for 14 days</li>
          <li>3 randomly selected winners will be chosen from all eligible reviews</li>
        </ul>
      </>
    ),
    negative: (percent, code) => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          Enjoy your {percent}% discount on all jewelry with promotional code{' '}
          <span className={styles.promoCodePlain}>{code}</span>
        </p>
        <p className={styles.hint}>Coupon is valid for 14 days</p>
      </div>
    ),
  },
  lal: {
    intro: () => (
      <p className={styles.successIntro}>
        Share your experience with everyone for a chance to win an extra $100 voucher –{' '}
        <a href={TRUSTPILOT.reviewUrl} className={styles.successLink}>Click here &gt;</a>
      </p>
    ),
    outro: (percent, code) => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          Plus enjoy {percent}% off with coupon code:{' '}
          <strong className={styles.promoCode}>{code}</strong>
        </p>
        <p className={styles.hint}>*Valid for 14 days</p>
      </div>
    ),
    // No voucher draw, so no "Plus"
    negative: (percent, code) => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          Enjoy {percent}% off with coupon code:{' '}
          <strong className={styles.promoCode}>{code}</strong>
        </p>
        <p className={styles.hint}>*Valid for 14 days</p>
      </div>
    ),
  },
  tgr: {
    intro: () => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>we want to share your theo grace experience with everyone.</p>
        <p className={styles.successIntro}>
          <a href={TRUSTPILOT.reviewUrl} className={styles.successLink}>
            Click to share your review on Trustpilot and enter to win!
          </a>
        </p>
      </div>
    ),
    outro: (percent) => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          We’ve just sent your {percent}% off coupon code to your inbox as a thank you for your review!
        </p>
        <p className={styles.successIntro}>
          {/* Placeholder link (no href) until it has a destination */}
          <a className={styles.successLink}>check your inbox &amp; unlock {percent}% off</a>
        </p>
        <ul className={styles.promoFinePrint}>
          <li>One randomly selected winner will be chosen from all eligible reviews every month!</li>
        </ul>
      </div>
    ),
    negative: (percent) => (
      <div className={styles.promoGroup}>
        <p className={styles.successIntro}>
          We’ve just sent your {percent}% off coupon code to your inbox as a thank you for your review!
        </p>
        <p className={styles.successIntro}>
          {/* Placeholder link (no href) until it has a destination */}
          <a className={styles.successLink}>check your inbox &amp; unlock {percent}% off</a>
        </p>
      </div>
    ),
  },
  ib: {
    intro: (percent, code) => (
      <>
        <hr className={styles.promoDivider} />
        <p className={styles.promoHeadline}>Enjoy {percent}% OFF with code {code}</p>
      </>
    ),
    outro: () => (
      <ul className={styles.promoList}>
        <li>Full name needed for Israel Blessing to contact voucher winners</li>
        <li>Coupon is valid for 14 days</li>
        <li>3 randomly selected winners will be chosen from all eligible reviews</li>
      </ul>
    ),
    negative: (percent, code) => (
      <>
        <hr className={styles.promoDivider} />
        <div className={styles.promoGroup}>
          <p className={styles.promoHeadline}>Enjoy {percent}% OFF with code {code}</p>
          <p className={styles.hint}>Coupon is valid for 14 days</p>
        </div>
      </>
    ),
  },
}

export interface CustomerFeedbackClientProps {
  /** Open straight on the success screen — the shareable /success link. */
  initialSubmitted?: boolean
  /** Open with every empty field in error — the shareable /error link. */
  initialShowErrors?: boolean
  /** Success-screen version from ?v= on load. */
  initialVersion?: FeedbackSuccessVersion
}

export default function CustomerFeedbackClient({
  initialSubmitted = false,
  initialShowErrors = false,
  initialVersion = 'v3',
}: CustomerFeedbackClientProps) {
  const pathname = usePathname()
  const router = useRouter()
  const brand = getBrandFromPathname(pathname)
  const { StarIcon, FileUploadIcon, XIcon, CheckmarkIcon, CheckboxIcon, ClipboardCopyIcon } = BRAND_ICONS[brand]

  const navLinks = prefixNavLinks(brand, DEFAULT_NAV_LINKS)
  const footerColumns = prefixFooterColumns(brand, DEFAULT_FOOTER_COLUMNS)
  const topline = {
    ...DEFAULT_TOPLINE,
    helpHref:    withBrandPrefix(brand, DEFAULT_TOPLINE.helpHref),
    trackHref:   withBrandPrefix(brand, DEFAULT_TOPLINE.trackHref),
    contactHref: withBrandPrefix(brand, DEFAULT_TOPLINE.contactHref),
  }

  // Stand-in for a real order: OAL shows a single-item order, the other brands
  // show a two-item one (which puts a divider between the two products).
  const products = getBrandProducts(brand).slice(0, brand === 'oal' ? 1 : 2)
  const brandName = getBrandMeta(brand).label
  // Form copy writes the brand as its wordmark: theo grace is all lowercase
  const brandWordmark = brand === 'tgr' ? 'theo grace' : brandName

  // Reward copy, all derived from the brand's percentage
  const discountPercent = DISCOUNT_PERCENT[brand]
  const discountAmount = `${discountPercent}% Off`
  const discountCode = DISCOUNT_CODE[brand] ?? `THANKU${discountPercent}`

  const [productFeedback, setProductFeedback] = useState<Record<number, ProductFeedback>>({})
  // Products whose last photo pick went over MAX_PHOTOS
  const [photoErrors, setPhotoErrors] = useState<Record<number, boolean>>({})
  // Set by a Submit with fields missing. From then on each empty field shows its
  // error, which clears as soon as that field is filled in.
  const [showErrors, setShowErrors] = useState(initialShowErrors)
  const [score, setScore] = useState<number | null>(null)
  const submitted = initialSubmitted
  const [copied, setCopied] = useState(false)

  // Success-screen version — V3 unless the URL asks for another (?v=v1 | v2 | v4).
  // There's no on-page picker; the other versions stay reachable by link.
  const searchParams = useSearchParams()
  const version = searchParams.has('v') ? parseSuccessVersion(searchParams.get('v') ?? undefined) : initialVersion
  const successHref = `/${brand}/customer-feedback/success?v=${version}`
  const shareImage = SHARE_THE_LOVE_IMAGE[brand]
  const offerImage = FEEDBACK_OFFER_IMAGE[brand]
  // V2 and V4 both give the thank-you discount; V4 adds an image under the intro
  const showDiscount = version === 'v2' || version === 'v4'
  // V3 — brands with a review promo get its intro + "Click here", and their code under the image
  const reviewPromo = version === 'v3' ? REVIEW_PROMO[brand] : undefined
  // V3 — a negative review gets only the discount (no Trustpilot, image or prize draw)
  const review = parseReview(searchParams.get('review'))
  const negativePromo = reviewPromo && review === 'negative' ? reviewPromo : undefined
  const changeReview = (next: FeedbackReview) => {
    const params = new URLSearchParams(searchParams.toString())
    if (next === 'positive') params.delete('review')
    else params.set('review', next)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const scoreError = showErrors && score === null

  const feedbackFor = (id: number): ProductFeedback => productFeedback[id] ?? EMPTY_FEEDBACK

  const updateProduct = (id: number, patch: Partial<ProductFeedback>) =>
    setProductFeedback((prev) => ({ ...prev, [id]: { ...feedbackFor(id), ...patch } }))

  const setPhotoError = (id: number, hasError: boolean) =>
    setPhotoErrors((prev) => ({ ...prev, [id]: hasError }))

  // Attach the picked files as previews. A pick that would go over MAX_PHOTOS is
  // rejected whole and shows the error; the photos already attached stay. Object URLs are revoked when the
  // shopper removes a photo, so nothing is left dangling for the ones dropped.
  function addPhotos(id: number, files: FileList | null) {
    if (!files || files.length === 0) return
    if (feedbackFor(id).photos.length + files.length > MAX_PHOTOS) {
      setPhotoError(id, true)
      return
    }
    setPhotoError(id, false)
    const picked = Array.from(files).map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }))
    updateProduct(id, { photos: [...feedbackFor(id).photos, ...picked] })
  }

  function removePhoto(id: number, url: string) {
    URL.revokeObjectURL(url)
    setPhotoError(id, false)
    updateProduct(id, { photos: feedbackFor(id).photos.filter((photo) => photo.url !== url) })
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Every field is mandatory except photos; consent is needed once photos are attached
    const complete = score !== null && products.every((product) => {
      const answers = feedbackFor(product.id)
      return answers.rating > 0 && answers.recommend !== null && answers.review.trim() !== ''
        && (answers.photos.length === 0 || answers.photoConsent)
    })
    if (!complete) {
      setShowErrors(true)
      // Once the errors have rendered, take the shopper to the first one
      const form = event.currentTarget
      requestAnimationFrame(() => {
        const field = form.querySelector<HTMLElement>('[aria-invalid="true"]')
        const target = field?.getAttribute('role') === 'radiogroup'
          ? field.querySelector<HTMLElement>('[tabindex="0"]')
          : field
        target?.focus({ preventScroll: true })
        target?.scrollIntoView({ block: 'center' })
      })
      return
    }

    const payload = {
      brand,
      products: products.map((product) => {
        const { photos, ...answers } = feedbackFor(product.id)
        return { id: product.id, ...answers, photos: photos.map((photo) => photo.name) }
      }),
      score,
    }
    // TODO: no feedback endpoint exists in this project yet — POST the payload
    // once one is available (e.g. `await fetch('/api/feedback', { method: 'POST', … })`).
    console.log('[customer-feedback] submit', payload)
    // The success screen has its own URL, so it can be shared or reloaded
    router.push(successHref)
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(discountCode)
      setCopied(true)
    } catch {
      // Clipboard blocked (permissions, or a non-secure context) — the code is
      // still on screen for the shopper to copy by hand.
      setCopied(false)
    }
  }

  return (
    <div className={styles.page}>
      <Header variant="white" brand={brand} navLinks={navLinks} topline={topline} />

      <main id="main-content" className={styles.main}>
        <div className={styles.container}>
          {submitted ? (
            /* ── Success screen — its own URL (/customer-feedback/success) ── */
            <section className={styles.card} aria-labelledby="cf-success-heading">
              <div className={styles.success}>
                <span className={styles.successCheck} aria-hidden="true">
                  <CheckmarkIcon size={24} />
                </span>
                <h2 id="cf-success-heading" className={styles.successTitle}>
                  {FEEDBACK_SUCCESS_TITLE[brand]}
                </h2>
              </div>

              {negativePromo ? (
                /* V3, negative review — just the discount and its validity */
                <div className={styles.successBody}>
                  {negativePromo.negative(discountPercent, discountCode)}

                  <Button href={`/${brand}`} variant="primary" className={styles.successCta}>
                    Continue Shopping
                  </Button>
                </div>
              ) : (
              <div className={styles.successBody}>
                {showDiscount ? (
                  /* V2 / V4 — the thank-you discount for the next order */
                  <>
                    <p className={styles.successIntro}>
                      Your review helps other jewelry lovers shop with confidence, and we’ve
                      sent your {discountPercent}% off code to your inbox too.
                    </p>

                    {/* V4 — the brand's image between the intro and the discount.
                        Until a brand supplies one, a placeholder frame holds its place. */}
                    {version === 'v4' && (
                      <div className={`${styles.brandImageFrame} ${offerImage ? styles.brandImageFilled : ''}`}>
                        {offerImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={offerImage} alt="" className={styles.brandImage} />
                        ) : (
                          <span className={styles.brandImagePlaceholder} aria-hidden="true">
                            <span className={styles.brandImagePlaceholderTitle}>{brandName} image</span>
                            <span className={styles.hint}>1200 × 800</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className={styles.offer}>
                      <p className={styles.offerAmount}>{discountAmount}</p>
                      <p className={styles.offerLabel}>Your next order</p>
                    </div>

                    <div className={styles.codeGroup}>
                      <button type="button" className={styles.code} onClick={copyCode}>
                        <span className={styles.codeValue}>{discountCode}</span>
                        <span className={styles.codeIcon} aria-hidden="true">
                          <ClipboardCopyIcon size={20} />
                        </span>
                        <span className={styles.srOnly}>Copy discount code</span>
                      </button>
                      <p className={styles.codeStatus} role="status">
                        {copied ? 'Code copied' : ''}
                      </p>
                    </div>
                  </>
                ) : reviewPromo ? (
                  /* V3 with a review promo (LAL, TGR) — the intro links to Trustpilot too */
                  reviewPromo.intro(discountPercent, discountCode)
                ) : (
                  <p className={styles.successIntro}>
                    Your review helps other jewelry lovers shop with confidence.
                  </p>
                )}

                {/* V1 — the Share the Love widget from the thank-you page */}
                {version === 'v1' && <ShareTheLove headingId="cf-share-title" className={styles.share} />}

                {/* V3 — the brand's own artwork, linking to Trustpilot. Until a
                    brand supplies one, a placeholder frame holds its place. */}
                {version === 'v3' && reviewPromo?.banner?.(shareImage)}
                {version === 'v3' && !reviewPromo?.banner && (
                  <a
                    href={TRUSTPILOT.reviewUrl}
                    className={`${styles.brandImageLink} ${shareImage ? styles.brandImageFilled : ''}`}
                    aria-label="Leave a review on Trustpilot"
                  >
                    {shareImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={shareImage} alt="" className={styles.brandImage} />
                    ) : (
                      <span className={styles.brandImagePlaceholder} aria-hidden="true">
                        <span className={styles.brandImagePlaceholderTitle}>{brandName} image</span>
                        <span className={styles.hint}>1200 × 800 · links to Trustpilot</span>
                      </span>
                    )}
                  </a>
                )}

                {/* V3 with a review promo — the thank-you offer, then its fine print */}
                {reviewPromo?.outro(discountPercent, discountCode)}

                <Button href={`/${brand}`} variant="primary" className={styles.successCta}>
                  Continue Shopping
                </Button>
              </div>
              )}
            </section>
          ) : (
            <>
            <header className={styles.pageHeader}>
              <h1 className={styles.pageTitle}>Customer Feedback</h1>
              <p className={styles.pageSubtitle}>
                Leave a review and earn a thank-you discount for your next order. Takes about 2 minutes.
              </p>
            </header>

            <form className={styles.form} onSubmit={handleSubmit}>
              {/* ── Step 1 — rate each product ─────────────────────────────── */}
              <section className={styles.card} aria-labelledby="cf-step1-heading">
                <p className={styles.stepLabel}>Step 1 of 2</p>
                <h2 id="cf-step1-heading" className={styles.cardTitle}>
                  How would you rate your jewelry?
                </h2>

                <div className={styles.products}>
                  {products.map((product) => {
                    const answers = feedbackFor(product.id)
                    const nameId = `cf-product-${product.id}-name`
                    const recommendId = `cf-product-${product.id}-recommend`
                    const reviewId = `cf-product-${product.id}-review`
                    const photosId = `cf-product-${product.id}-photos`
                    const photosErrorId = `${photosId}-error`
                    const tooManyPhotos = photoErrors[product.id] ?? false
                    // Photos are optional — the only photo error is picking too many
                    const photoError = tooManyPhotos
                    const ratingError = showErrors && answers.rating === 0
                    const recommendError = showErrors && answers.recommend === null
                    const reviewError = showErrors && answers.review.trim() === ''
                    // Consent is only needed once photos are attached
                    const consentError = showErrors && answers.photos.length > 0 && !answers.photoConsent
                    const ratingErrorId = `cf-product-${product.id}-rating-error`
                    const recommendErrorId = `${recommendId}-error`
                    const reviewErrorId = `${reviewId}-error`
                    const consentErrorId = `cf-product-${product.id}-consent-error`

                    return (
                      <div key={product.id} className={styles.product}>
                        <div className={styles.productTop}>
                          <span className={styles.productMedia}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={product.image}
                              alt={product.name}
                              className={styles.productImage}
                              loading="lazy"
                            />
                          </span>

                          <div className={styles.productInfo}>
                            <p id={nameId} className={styles.productName}>{product.name}</p>
                            {/* Stars and their hint: stacked on mobile, side by side on desktop */}
                            <div className={styles.ratingRow}>
                              <StarInput
                                value={answers.rating}
                                onChange={(rating) => updateProduct(product.id, { rating })}
                                labelledBy={nameId}
                                StarIcon={StarIcon}
                                errorId={ratingError ? ratingErrorId : undefined}
                              />
                              <p className={styles.hint}>
                                {answers.rating > 0
                                  ? `${answers.rating} of 5`
                                  : 'Tap to rate'}
                              </p>
                            </div>
                            {ratingError && (
                              <FieldError id={ratingErrorId}>Please select a rating</FieldError>
                            )}
                          </div>
                        </div>

                        <div className={styles.recommendRow}>
                          <span id={recommendId} className={styles.fieldLabel}>
                            Would you recommend it?
                          </span>
                          <YesNo
                            value={answers.recommend}
                            onChange={(recommend) => updateProduct(product.id, { recommend })}
                            labelledBy={recommendId}
                            errorId={recommendError ? recommendErrorId : undefined}
                          />
                          {recommendError && (
                            <FieldError id={recommendErrorId}>Please select Yes or No</FieldError>
                          )}
                        </div>

                        <div className={styles.fieldGroup}>
                          <label htmlFor={reviewId} className={styles.fieldLabel}>
                            We&apos;d love to hear about your experience with {brandWordmark}. Tell us
                            what you loved, how it fits, how it looks in real life, or anything
                            you think the other customers would find helpful.
                          </label>
                          <textarea
                            id={reviewId}
                            className={`${styles.textarea} ${reviewError ? styles.fieldInvalid : ''}`}
                            aria-invalid={reviewError || undefined}
                            aria-describedby={reviewError ? reviewErrorId : undefined}
                            rows={3}
                            placeholder={REVIEW_PLACEHOLDER}
                            value={answers.review}
                            onChange={(event) => updateProduct(product.id, { review: event.target.value })}
                          />
                          {reviewError && (
                            <FieldError id={reviewErrorId}>Please write your review</FieldError>
                          )}
                        </div>

                        {/* Photo upload — the whole box is the file picker */}
                        <div className={styles.upload}>
                          <p className={styles.uploadTitle}>Add photos</p>
                          <p className={styles.hint}>Show other shoppers how it looks in real life.</p>

                          {/* One input drives both states — the empty-state box and
                              the "add another" tile are both labels pointing at it. */}
                          <input
                            id={photosId}
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={answers.photos.length >= MAX_PHOTOS}
                            className={styles.uploadInput}
                            aria-invalid={photoError || undefined}
                            aria-describedby={photoError ? photosErrorId : undefined}
                            onChange={(event) => {
                              addPhotos(product.id, event.target.files)
                              // Allow re-picking the same file after a removal
                              event.target.value = ''
                            }}
                          />

                          {answers.photos.length === 0 ? (
                            /* Empty state — the wide upload box */
                            <label className={`${styles.uploadBox} ${photoError ? styles.fieldInvalid : ''}`} htmlFor={photosId}>
                              <span className={styles.uploadTile} aria-hidden="true">
                                <FileUploadIcon size={24} />
                              </span>
                              <span className={styles.uploadCopy}>
                                <span className={styles.uploadCta}>Upload your photos</span>
                                <span className={styles.hint}>Select up to {MAX_PHOTOS} images from your device</span>
                              </span>
                            </label>
                          ) : (
                            /* With photos — thumbnails, then a square tile to add more,
                               hidden once MAX_PHOTOS are attached.
                               Removing the last photo restores the box above. */
                            <ul className={styles.thumbs}>
                              {answers.photos.map((photo) => (
                                <li key={photo.url} className={styles.thumb}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={photo.url} alt={photo.name} className={styles.thumbImage} />
                                  <button
                                    type="button"
                                    className={styles.thumbRemove}
                                    aria-label={`Remove ${photo.name}`}
                                    onClick={() => removePhoto(product.id, photo.url)}
                                  >
                                    <XIcon size={12} />
                                  </button>
                                </li>
                              ))}
                              {answers.photos.length < MAX_PHOTOS && (
                                <li>
                                  <label className={`${styles.thumbAdd} ${photoError ? styles.fieldInvalid : ''}`} htmlFor={photosId}>
                                    <FileUploadIcon size={24} />
                                    <span className={styles.srOnly}>Add another photo</span>
                                  </label>
                                </li>
                              )}
                            </ul>
                          )}

                          {photoError && (
                            <FieldError id={photosErrorId} announce>
                              You can upload a maximum of {MAX_PHOTOS} images
                            </FieldError>
                          )}

                          {/* Consent to reuse the uploaded photos */}
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={answers.photoConsent}
                            aria-invalid={consentError || undefined}
                            aria-describedby={consentError ? consentErrorId : undefined}
                            className={styles.consent}
                            onClick={() => updateProduct(product.id, { photoConsent: !answers.photoConsent })}
                          >
                            <span className={styles.consentBox} aria-hidden="true">
                              {answers.photoConsent ? (
                                <span className={styles.consentChecked}>
                                  <CheckmarkIcon size={12} />
                                </span>
                              ) : (
                                <CheckboxIcon size={24} />
                              )}
                            </span>
                            <span className={styles.consentLabel}>
                              I agree to let {brandWordmark} use the photos I upload on this website.
                            </span>
                          </button>
                          {consentError && (
                            <FieldError id={consentErrorId}>Please agree to continue</FieldError>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* ── Step 2 — recommendation score + submit ─────────────────── */}
              <section className={styles.card} aria-labelledby="cf-step2-heading">
                <p className={styles.stepLabel}>Step 2 of 2</p>
                <h2 id="cf-step2-heading" className={styles.cardTitle}>
                  How likely are you to recommend us to a friend?
                </h2>

                <div className={styles.scale}>
                  <div
                    className={styles.scaleRow}
                    role="radiogroup"
                    aria-labelledby="cf-step2-heading"
                    aria-invalid={scoreError || undefined}
                    aria-describedby={scoreError ? 'cf-score-error' : undefined}
                  >
                    {SCORES.map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={score === value}
                        tabIndex={score === value || (score === null && value === 0) ? 0 : -1}
                        className={`${styles.choice} ${styles.scaleBtn} ${score === value ? styles.choiceSelected : ''} ${scoreError ? styles.fieldInvalid : ''}`}
                        onClick={() => setScore(value)}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                  <div className={styles.scaleLegend}>
                    <span className={styles.hint}>Not Likely</span>
                    <span className={styles.hint}>Very Likely</span>
                  </div>
                  {scoreError && (
                    <div className={styles.scaleError}>
                      <FieldError id="cf-score-error">Please select a score</FieldError>
                    </div>
                  )}
                </div>

                <div className={styles.submitRow}>
                  <Button type="submit" variant="primary" className={styles.submitBtn}>
                    Submit
                  </Button>
                </div>
              </section>
            </form>
            </>
          )}
        </div>

        {/* Negative review — the homepage Best Sellers row, full width under the card */}
        {submitted && negativePromo && <BestSellersCarousel brand={brand} title="This Week’s Best Sellers" compact className={styles.successCarousel} />}

        {/* Design preview: which review outcome the success screen shows (V3) */}
        {submitted && reviewPromo && (
          <div className={styles.reviewToggle} role="group" aria-label="Review outcome preview">
            {REVIEW_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-label={option.description}
                aria-pressed={review === option.value}
                onClick={() => changeReview(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </main>

      <Footer columns={footerColumns} />
    </div>
  )
}
