'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as oalIcons from '@/src/components/icons/oal'
import * as mnnIcons from '@/src/components/icons/mnn'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons from '@/src/components/icons/ib'
import type { IconProps } from '@/src/components/icons/Icon'
import { useCart, WARRANTY_CENTS, promotionalDiscount } from '../_context/CartContext'
import type { CartItem, GiftPackaging } from '../_context/CartContext'
import { useDemoCartSync } from '../_context/useDemoCartSync'
import { GiftTray, GiftTrayPanel } from '../_components/cart/GiftTray'
import { Usps } from '../_components/cart/Usps'
import { optionsForItem, type DesignOption, type GiftOption } from '../_components/cart/GiftingOptions/types'
/* The very panels the checkout uses — the cart page makes the same offer, so
   it collects the same fields in the same place. Which one is on follows the
   prototype's existing gifting switch. */
import { GiftingDrawer } from '../_components/cart/GiftingOptions/GiftingDrawer'
import { GiftPanel } from '../_components/cart/GiftingV2/GiftPanel'
import { getGiftOptions } from '../_config/giftOptions'
import { BRAND_GIFT_CONFIG, type BrandKey } from '../_config/brands'
import { readFlow, readGiftingVariant, readCartNoteVariant, readCheckoutCtaVariant, readStickyTotal, readMobileCta, readCtaReminder, readCartMessaging, readCartMessagingPosition, readCartMessagingLocation, displayCartNote, type CartNoteVariant } from '../_config/demoParams'
import { getBrandFeatures, getFlowConfig } from '../_config/flow'
import { Header } from '../_components/Header'
import { CheckoutFooter } from '../_components/CheckoutFooter'
import { Button } from '../_components/Button'
import {
  ShippingOptions,
  shippingFontStyle,
  shippingMethodsFor,
} from '../_components/ShippingOptions'
import { getBrandFromPathname } from '../_config/brands'
import { prefixFooterColumns, prefixNavLinks, withBrandPrefix } from '../_config/brandPaths'
import { DEFAULT_FOOTER_COLUMNS, DEFAULT_NAV_LINKS, DEFAULT_TOPLINE } from '../_config/siteContent'
import styles from './CartPage.module.css'
/* Promo styling comes straight from the checkout's sheet: the same control,
   the same rules, so the two pages cannot drift apart. */
import checkoutStyles from '../checkout/CheckoutPage.module.css'

// ─── Brand icons ──────────────────────────────────────────────────────────────

interface BrandIcons {
  TrashCanIcon:  React.ComponentType<IconProps>
  ChevronIcon:   React.ComponentType<IconProps>
  DropdownIcon:  React.ComponentType<IconProps>
  GiftIcon:      React.ComponentType<IconProps>
  PlusMinusIcon: React.ComponentType<IconProps>
  ArrowIcon:     React.ComponentType<IconProps>
  ShippingIcon:  React.ComponentType<IconProps>
  WarrantyIcon:  React.ComponentType<IconProps>
  ReturnIcon:    React.ComponentType<IconProps>
  CheckmarkIcon: React.ComponentType<IconProps>
  CouponIcon:    React.ComponentType<IconProps>
  /* The protection plan's checkbox, shared with the floating cart's V1 row. */
  CheckboxIcon:  React.ComponentType<IconProps>
  /* Required by the shared gift-option card and the checkout's gifting panels,
     both of which the cart page reuses. */
  XIcon:         React.ComponentType<IconProps>
  AiMagicIcon:   React.ComponentType<IconProps>
  WarningIcon:   React.ComponentType<IconProps>
  /* LAL only — leads the free-preview tag on a cart item. */
  EyeOpenIcon?:  React.ComponentType<IconProps>
}

const BRAND_ICONS: Record<string, BrandIcons> = {
  oal: oalIcons,
  mnn: mnnIcons,
  tgr: tgrIcons,
  lal: lalIcons,
  ib:  ibIcons,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** The add-on as the floating cart sells it — same words, same price. */
const PLAN_TITLE = '5-Year Jewelry Protection Plan'

function formatPrice(cents: number): string {
  const dollars = cents / 100
  return `$${dollars % 1 === 0 ? dollars.toFixed(0) : dollars.toFixed(2)}`
}

// ─── Data ─────────────────────────────────────────────────────────────────────

interface UpsellProduct {
  id:             string
  name:           string
  price:          number
  originalPrice?: number
  image:          string
  isPersonalized: boolean
}

/**
 * Parked, not removed: flip any of these to true to bring the section back.
 * The markup, data and styles all stay where they are.
 */
const SHOW_UPSELL_CAROUSEL = false
const SHOW_CONTINUE_SHOPPING = false

/** The bag's shipping methods and what each adds to the total, in cents */
type CartShippingId = 'free' | 'express' | 'urgent'
const SHIPPING_COST_CENTS: Record<CartShippingId, number> = { free: 0, express: 1495, urgent: 2995 }
/* The per-item protection plan. Still sold in the floating cart, and its price
   still counts towards this page's totals — only the control here is parked. */
const SHOW_ITEM_WARRANTY = false

const UPSELL_PRODUCTS: UpsellProduct[] = [
  {
    id: 'lock-luna-charm',
    name: 'Lock & Luna Charm with Moissanite - Gold',
    price: 10500,
    image: 'https://cdn.oakandluna.com/digital-asset/product/lock-luna-charm-with-round-cut-moissanite-gold-vermeil-6.jpg',
    isPersonalized: false,
  },
  {
    id: 'herringbone-chain',
    name: 'Herringbone Slim Chain Necklace - Gold Vermeil',
    price: 9500,
    originalPrice: 11500,
    image: 'https://cdn.oakandluna.com/digital-asset/products/herringbone-thin-chain-necklace-gold-vermeil-4.jpg',
    isPersonalized: false,
  },
  {
    id: 'singapore-chain-name',
    name: 'Singapore Chain Name Necklace - Gold Vermeil',
    price: 11000,
    image: 'https://cdn.oakandluna.com/digital-asset/product/singapore-chain-name-necklace-gold-vermeil-8.jpg',
    isPersonalized: true,
  },
  {
    id: 'inez-heart-necklace',
    name: 'Inez Initial Heart Necklace with Diamond - Gold',
    price: 13000,
    originalPrice: 15000,
    image: 'https://cdn.oakandluna.com/digital-asset/product/red-heart-inez-initial-necklace-with-diamond-gold-vermeil-2.jpg',
    isPersonalized: false,
  },
  {
    id: 'multiple-name-necklace',
    name: 'Multiple Name Necklace - Gold Vermeil',
    price: 12500,
    image: 'https://cdn.oakandluna.com/digital-asset/products/multiple-name-necklace-vermeil-gold-plated-1.jpg',
    isPersonalized: true,
  },
]

// ─── Progress Steps ────────────────────────────────────────────────────────────

function ProgressSteps() {
  const steps = ['My Bag', 'Contact Information', 'Payment & Shipping']
  return (
    <div className={styles.progressSteps} aria-label="Checkout steps">
      {steps.map((label, i) => (
        <div key={label} className={styles.stepWrapper}>
          {i > 0 && <div className={styles.stepLine} aria-hidden="true" />}
          <div className={styles.step}>
            <div
              className={styles.stepCircle}
              data-active={i === 0 ? 'true' : 'false'}
              aria-current={i === 0 ? 'step' : undefined}
            >
              <span className={styles.stepNumber}>{i + 1}</span>
            </div>
            <span className={styles.stepLabel} data-active={i === 0 ? 'true' : 'false'}>
              {label}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Cart Item Row ─────────────────────────────────────────────────────────────

/** One item's packaging, being configured. Mirrors what the panel collects. */
interface GiftDraft {
  itemId:   string
  optionId: string
  note:     string
  design:   string | null
  pname:    string
  photo:    boolean
}

interface CartItemRowProps {
  item:     CartItem
  onRemove: (id: string) => void
  icons:    BrandIcons
  /** The packaging this line can take — its own, or the brand's catalogue. */
  giftOptions:  GiftOption[]
  /** Printed artwork, so a saved design resolves back to its image. */
  designs:      DesignOption[]
  onSelectGift: (itemId: string, option: GiftOption) => void
  onRemoveGift: (itemId: string) => void
  /** False on brands whose products no plan covers. */
  showWarranty: boolean
  onToggleWarranty: (itemId: string) => void
  /** How the line's own note shows: V1 a line above the item, V2 a ribbon over its image. */
  cartNoteVariant: CartNoteVariant
}

function CartItemRow({ item, onRemove, icons, giftOptions, designs, onSelectGift, onRemoveGift, showWarranty, onToggleWarranty, cartNoteVariant }: CartItemRowProps) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  // Lifted out of the tray so the control and its cards can sit in different
  // rows: the control belongs with the copy, the cards below the whole row.
  const [trayOpen, setTrayOpen] = useState(false)

  const giftTray = (
    <GiftTray
      itemId={item.id}
      itemName={item.name}
      options={giftOptions}
      /* The product brings its own options, so what it offers is its own note
         card — the same test the checkout's gifting section makes. */
      optionsAreItemBound={(item.giftOptions?.length ?? 0) > 0}
      selectedOptionId={item.giftPackaging?.optionId}
      designs={designs}
      selectedDesign={item.giftPackaging?.selectedDesign}
      icons={icons}
      open={trayOpen}
      onToggle={() => setTrayOpen(o => !o)}
      onSelect={option => onSelectGift(item.id, option)}
      onRemove={() => onRemoveGift(item.id)}
      onEdit={option => onSelectGift(item.id, option)}
    />
  )
  // Built once, placed twice — the cards belong under the price on desktop and
  // across the whole row on mobile. Only one placement is ever displayed.
  // What the tray shows as bought: the option resolved against the options
  // this line can actually take. The raw presence of `giftPackaging` is not the
  // same test — an option from another brand's catalogue does not resolve — and
  // letting the two disagree left the tray offering packaging that was already
  // being charged for.
  const chosenGift = giftOptions.find(o => o.id === item.giftPackaging?.optionId) ?? null

  const giftPanel = trayOpen && !chosenGift && giftOptions.length > 0 ? (
    <GiftTrayPanel
      options={giftOptions}
      icons={icons}
      onSelect={option => { onSelectGift(item.id, option); setTrayOpen(false) }}
    />
  ) : null

  // The floating cart's V1 checkbox row, on the bag page so a plan added there
  // is visible — and removable — here too. Both write the same cart state, so
  // the two surfaces cannot disagree.
  const warrantyRow = !showWarranty ? null : item.warranty ? (
    // Added: the offer is settled, so it reads as a line on the bag — the same
    // tick, name, price and bin as the packaging added above it, rather than a
    // ticked checkbox still phrased as an invitation.
    <div className={styles.warrantyAdded}>
      <span className={styles.warrantyAddedCheck} aria-hidden="true">
        <icons.CheckmarkIcon size={16} />
      </span>
      <span className={styles.warrantyAddedName}>{PLAN_TITLE}</span>
      <span className={styles.warrantyAddedPrice}>{formatPrice(WARRANTY_CENTS)}</span>
      <button
        type="button"
        className={styles.warrantyAddedRemove}
        aria-label={`Remove the ${PLAN_TITLE} from ${item.name}`}
        onClick={() => onToggleWarranty(item.id)}
      >
        <icons.TrashCanIcon size={20} />
      </button>
    </div>
  ) : (
    <div className={styles.itemWarrantyRow}>
      <button
        type="button"
        role="checkbox"
        aria-checked={false}
        className={styles.warrantyToggle}
        onClick={() => onToggleWarranty(item.id)}
      >
        <span className={styles.warrantyCheckbox} aria-hidden="true">
          <icons.CheckboxIcon size={24} />
        </span>
        <span className={styles.warrantyLabel}>
          Add a {PLAN_TITLE} for{' '}
          <span className={styles.warrantyPrice}>{formatPrice(WARRANTY_CENTS)}</span>
        </span>
      </button>
    </div>
  )

  const hasOptions = item.selectedOptions && item.selectedOptions.length > 0
  const { TrashCanIcon, DropdownIcon, EyeOpenIcon } = icons

  // A promise bound to this item (e.g. LAL Royal Romance's free preview), as a
  // beige tag led by an open eye. EyeOpenIcon is LAL-only, like the note itself.
  const noteTag = item.cartNote && (
    <p className={`${styles.itemNote} ${cartNoteVariant === 'v3' ? styles.itemNoteFlush : ''}`}>
      {EyeOpenIcon && <EyeOpenIcon size={16} />}
      {displayCartNote(item.cartNote)}
    </p>
  )

  return (
    <article className={styles.cartItem}>
      {item.cartNote && cartNoteVariant === 'v2' ? (
        // V2: the item's note as a theme ribbon over its image
        <div className={styles.itemImageNoteWrap}>
          <img src={item.image} alt={item.name} className={styles.itemImage} />
          <span className={styles.itemNoteRibbon}>{displayCartNote(item.cartNote)}</span>
        </div>
      ) : (
        <img src={item.image} alt={item.name} className={styles.itemImage} />
      )}
      <div className={styles.itemContent}>
        {/* V3: the item's note as a tag above the product name */}
        {cartNoteVariant === 'v3' && noteTag}
        <div className={styles.itemTopRow}>
          <p className={styles.itemName}>{item.name}</p>
          <div className={styles.itemActions}>
            {item.isPersonalized && (
              <>
                <button type="button" className={styles.editLink}>Edit</button>
                <span className={styles.actionDivider} aria-hidden="true">|</span>
              </>
            )}
            <button
              type="button"
              className={styles.deleteButton}
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
            >
              <TrashCanIcon size={24} />
            </button>
          </div>
        </div>

        {/* V1: the item's note as a tag under the product name */}
        {cartNoteVariant === 'v1' && noteTag}

        <div className={styles.itemPrices}>
          {item.originalPrice && (
            <span className={styles.priceOriginal}>{formatPrice(item.originalPrice)}</span>
          )}
          <span className={styles.priceSelling}>{formatPrice(item.price)}</span>
        </div>

        {hasOptions && (
          <button
            type="button"
            className={styles.viewDetailsToggle}
            onClick={() => setDetailsOpen(prev => !prev)}
            aria-expanded={detailsOpen}
          >
            {/* The floating cart's View Details arrow: same icon, size and gap */}
            View details{' '}
            <span className={detailsOpen ? styles.chevronOpen : styles.chevronClosed} aria-hidden="true">
              <DropdownIcon size={24} />
            </span>
          </button>
        )}

        {detailsOpen && hasOptions && (
          <dl className={styles.optionsGrid}>
            {item.selectedOptions!.map(({ label, value }) => (
              <div key={label} className={styles.optionRow}>
                <dt className={styles.optionLabel}>{label}:</dt>
                <dd className={styles.optionValue}>{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {/* Desktop: the control sits with the copy, centred against the image. */}
        <div className={styles.itemGiftTrayInline}>
          {giftTray}
          {warrantyRow}
        </div>

        {/* Desktop: the cards follow the control in flow, so the gap between
            them is the tray's own and not whatever the image's row left over.
            They run past the image's foot, which is fine — the copy column
            starts to its right. */}
        {giftPanel && <div className={styles.itemGiftPanelInline}>{giftPanel}</div>}
      </div>

      {/* Mobile: a row of its own across the full width — the copy column
          beside the image is barely half a phone wide and the control wraps
          inside it. Same component, same lifted state, so the two placements
          cannot disagree; only one is ever displayed. */}
      <div className={styles.itemGiftTrayRow}>
        {giftTray}
        {warrantyRow}
      </div>

      {/* Mobile: a row of its own under the image, where the copy column is too
          narrow for a card. */}
      {giftPanel && <div className={styles.itemGiftPanel}>{giftPanel}</div>}
    </article>
  )
}

// ─── Upsell Card ──────────────────────────────────────────────────────────────

function UpsellCard({ product, icons }: { product: UpsellProduct; icons: BrandIcons }) {
  return (
    <div className={styles.upsellCard}>
      <div className={styles.upsellImageWrap}>
        <img src={product.image} alt={product.name} className={styles.upsellImage} loading="lazy" />
      </div>
      <div className={styles.upsellInfo}>
        <p className={styles.upsellName}>{product.name}</p>
        <div className={styles.upsellPrices}>
          {product.originalPrice && (
            <span className={styles.priceOriginal}>{formatPrice(product.originalPrice)}</span>
          )}
          <span className={styles.priceSelling}>{formatPrice(product.price)}</span>
        </div>
        <Button
          variant="upsell-primary"
          trailingIcon={<icons.PlusMinusIcon size={24} />}
          className={styles.upsellCardButton}
        >
          {product.isPersonalized ? 'Personalize Me' : 'Add To Bag'}
        </Button>
      </div>
    </div>
  )
}

// ─── Page Inner ────────────────────────────────────────────────────────────────

function CartPageInner() {
  const pathname = usePathname()
  const brand = getBrandFromPathname(pathname)
  const navLinks = prefixNavLinks(brand, DEFAULT_NAV_LINKS)
  const footerColumns = prefixFooterColumns(brand, DEFAULT_FOOTER_COLUMNS)
  const topline = {
    ...DEFAULT_TOPLINE,
    helpHref:  withBrandPrefix(brand, DEFAULT_TOPLINE.helpHref),
    trackHref: withBrandPrefix(brand, DEFAULT_TOPLINE.trackHref),
    contactHref: withBrandPrefix(brand, DEFAULT_TOPLINE.contactHref),
  }

  const { items, subtotal, removeItem, updateGiftPackaging, toggleWarranty } = useCart()
  const icons = BRAND_ICONS[brand]
  const searchParams = useSearchParams()

  // The bag is one shared store, so without this the previous brand's products
  // follow you here. Same rule the checkout uses.
  useDemoCartSync()

  // Printed designs are brand-scoped and shared by every option flagged `designs`.
  const giftDesigns = BRAND_GIFT_CONFIG[brand]?.assets?.designOptions ?? []
  const giftingVariant = readGiftingVariant(searchParams)
  // Desktop's extra Continue to Checkout: V1 sticky bottom bar, V2 quick checkout at the top
  const checkoutCta = readCheckoutCtaVariant(searchParams)
  // Mobile: the Order Total line above the sticky button, or the button alone
  const showStickyTotal = readStickyTotal(searchParams) === 'show'
  // Mobile: the checkout button in a sticky bar, or inline under My Bag
  const mobileCtaInline = readMobileCta(searchParams) === 'inline'
  // A text reminder by every extra Continue to Checkout — the sticky bar,
  // mobile Inline Top, and under My Bag in desktop V2/V3's top row — not the
  // Order Summary
  const ctaReminder = readCtaReminder(searchParams) === 'show' ? (
    <p className={styles.ctaReminder}>
      Please choose any gift packaging and your shipping before checking out.
    </p>
  ) : null
  // The messaging slot above My Bag: none, a campaign image, or text
  const messaging = readCartMessaging(searchParams)
  // …and where: under the My Bag title in the bag's column, or full width
  const messagingPosition = readCartMessagingPosition(searchParams)
  // …and above or below the My Bag title
  const messagingAbove = readCartMessagingLocation(searchParams) === 'above'
  /* A campaign image, or text on a background color. Placeholder content
     for now. */
  const messagingSlot =
    messaging === 'image' ? (
      <div className={`${styles.messaging} ${styles.messagingPhoto}`}>
        {/* Oak and Luna has its own campaign photo; the other brands share one */}
        <img
          src={brand === 'oal' ? '/images/cart/messaging-banner-oal.webp' : '/images/cart/messaging-banner.jpg'}
          alt=""
          className={`${styles.messagingImage} ${brand === 'oal' ? styles.messagingImageOal : ''}`}
        />
        {/* Live text over the photo (the photo's own text is painted out), no CTA */}
        <div className={styles.messagingOverlay}>
          <p className={styles.messagingEyebrow}>Our Gift to You</p>
          <p className={styles.messagingHeadline}>Complimentary <br className={styles.messagingBreak} />Express Shipping</p>
          <p className={styles.messagingBody}>Order before 12/21 for <br className={styles.messagingBreak} />guaranteed delivery by Christmas</p>
        </div>
      </div>
    ) : messaging === 'text' ? (
      <div className={`${styles.messaging} ${styles.messagingText}`}>
        <p className={styles.messagingEyebrow}>Our Gift to You:</p>
        <p className={styles.messagingHeadline}>Complimentary Express Shipping</p>
        <p className={styles.messagingBody}>Order before 12/21 for guaranteed delivery by Christmas</p>
      </div>
    ) : null
  // Shipping Options: Option 2 (the guarantee line with background), light,
  // in Text 4 — the chosen design, no longer switched from the demo bar.
  const shippingMethods = useMemo(() => shippingMethodsFor('v3-background', 'light'), [])
  const shippingFontVars = shippingFontStyle('text4') as CSSProperties
  const flowConfig = getFlowConfig(readFlow(searchParams))
  const features   = getBrandFeatures(brand)

  /** Every step forward carries the configuration, or the demo resets itself. */
  const query = searchParams.toString()
  const checkoutHref = `/${brand}/checkout${query ? `?${query}` : ''}`

  // Phase 3 has no bag page. Arriving here by link or by switching flow while
  // standing on it would strand the shopper on a page that flow does not have,
  // so move them on rather than render it.
  const router = useRouter()
  useEffect(() => {
    if (!flowConfig.hasCartPage) router.replace(checkoutHref)
  }, [flowConfig.hasCartPage, checkoutHref, router])

  const brandGiftOptions: GiftOption[] = getGiftOptions(brand).map(o => ({
    id:            o.id,
    name:          o.name,
    description:   o.description,
    price:         o.price,
    originalPrice: o.originalPrice,
    imageUrl:      o.image,
    designs:       o.designs,
    wantsName:     o.wantsName,
    wantsPhoto:    o.wantsPhoto,
  }))

  /** An item's own packaging when it brings some, else the brand's catalogue. */
  const giftOptionsFor = (item: CartItem): GiftOption[] =>
    optionsForItem(
      { id: item.id, name: item.name, imageUrl: item.image,
        giftOptions: item.giftOptions?.map(o => ({
          id: o.id, name: o.name, description: o.description, price: o.price,
          originalPrice: o.originalPrice, imageUrl: o.image,
          designs: o.designs, wantsName: o.wantsName, wantsPhoto: o.wantsPhoto,
        })) },
      brandGiftOptions,
    )

  // Choosing a packaging opens the panel rather than saving on the spot: the
  // note, the design and the name are the point of the offer, and there is
  // nowhere else on this page to write them.
  const [giftDraft, setGiftDraft] = useState<GiftDraft | null>(null)

  const handleSelectGift = (itemId: string, option: GiftOption) => {
    const existing = items.find(i => i.id === itemId)?.giftPackaging
    const sameOption = existing?.optionId === option.id
    setGiftDraft({
      itemId,
      optionId: option.id,
      // Designs are cosmetic, so the first is a safe default and saves a click.
      design: option.designs ? (sameOption ? existing.selectedDesign ?? null : giftDesigns[0]?.key ?? null) : null,
      note:   sameOption ? existing.giftNote ?? '' : '',
      pname:  sameOption ? existing.recipientName ?? '' : '',
      photo:  false,
    })
  }

  const handleRemoveGift = (itemId: string) => updateGiftPackaging(itemId, undefined)

  const draftItem   = giftDraft ? items.find(i => i.id === giftDraft.itemId) ?? null : null
  const draftOption = giftDraft && draftItem
    ? giftOptionsFor(draftItem).find(o => o.id === giftDraft.optionId) ?? null
    : null

  const giftingIcons = {
    GiftIcon:      icons.GiftIcon,
    CheckmarkIcon: icons.CheckmarkIcon,
    XIcon:         icons.XIcon,
    AiMagicIcon:   icons.AiMagicIcon,
    TrashCanIcon:  icons.TrashCanIcon,
    PlusMinusIcon: icons.PlusMinusIcon,
  }

  const generateGiftNote = async () => 'Wishing you a wonderful day filled with joy!'

  const closeGiftDraft = () => setGiftDraft(null)

  const saveGiftDraft = () => {
    if (!giftDraft || !draftOption) return
    const gift: GiftPackaging = {
      // The two legacy types predate the catalogue; the id is what identifies
      // the option now, and the name saves every reader a lookup.
      type:     draftOption.id.includes('personalized') ? 'personalized' : 'classic',
      optionId: draftOption.id,
      name:     draftOption.name,
      price:    draftOption.price,
      originalPrice: draftOption.originalPrice,
      giftNote:       giftDraft.note || undefined,
      selectedDesign: giftDraft.design ?? undefined,
      recipientName:  giftDraft.pname || undefined,
    }
    updateGiftPackaging(giftDraft.itemId, gift)
    closeGiftDraft()
  }

  /** What the packaging on this bag costs, kept beside the merchandise total. */
  const giftTotal = items.reduce((sum, item) => {
    const chosen = giftOptionsFor(item).find(o => o.id === item.giftPackaging?.optionId)
    return sum + (chosen?.price ?? 0)
  }, 0)

  const [selectedShipping, setSelectedShipping] = useState<CartShippingId>('free')

  /* The sticky Continue to Checkout bar shows while the Order Summary's own
     button is below the fold, and gives way to it once that button scrolls up
     to where the bar's button sits, so it looks as if the bar lands in place.
     Scrolling back up brings the bar back; where the summary's button is
     already on screen, the bar never shows. */
  const summaryRef = useRef<HTMLElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const [summaryCtaReached, setSummaryCtaReached] = useState(false)
  /* While a text field has focus (the promo code, say), the block does not
     stick, so it never sits over the field or the phone's keyboard */
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const isTextField = (el: EventTarget | null) =>
      el instanceof HTMLElement && (
        el.isContentEditable ||
        el instanceof HTMLTextAreaElement ||
        (el instanceof HTMLInputElement &&
          !['button', 'checkbox', 'radio', 'submit', 'reset', 'range', 'color', 'file', 'image', 'hidden'].includes(el.type))
      )
    const update = () => setTyping(isTextField(document.activeElement))
    // After a blur, focus lands on the next element a moment later
    const afterBlur = () => requestAnimationFrame(update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', afterBlur)
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', afterBlur)
    }
  }, [])
  // V2's top button is only for when the summary's own is out of sight
  const [summaryCtaInView, setSummaryCtaInView] = useState(false)
  /* V2's quick checkout row is only there on a screen too short to show the
     summary's button on load. Where the page fits, the row goes, and the My
     Bag title is back over the bag as in V1. Decided by the screen and the
     page's own height, never by scrolling, so the layout never shifts under a
     scroll. The test is the same in both layouts: where the summary's button
     would end with the row gone. */
  const quickRowRef = useRef<HTMLDivElement>(null)
  const titleRowStaysRef = useRef(false)
  const [quickRowNeeded, setQuickRowNeeded] = useState(true)
  const hasItems = items.length > 0
  useLayoutEffect(() => {
    let frame = 0
    const check = () => {
      frame = 0
      const inline = summaryRef.current?.querySelector(`.${styles.checkoutButton}`)
      const sticky = stickyRef.current?.querySelector(`.${styles.checkoutButton}`)
      if (!inline || !sticky) return
      const rect = inline.getBoundingClientRect()
      setSummaryCtaReached(rect.bottom <= sticky.getBoundingClientRect().bottom)
      setSummaryCtaInView(rect.top >= 0 && rect.bottom <= window.innerHeight)
      // Without the row, everything after it moves up by the row's height
      // and its margin: from its top to the top of whatever follows it (the
      // messaging, or the grid). A row hidden by CSS, as on mobile, has no
      // box and takes no room.
      const rowEl = quickRowRef.current
      const row = rowEl?.getBoundingClientRect()
      const next = rowEl?.nextElementSibling?.getBoundingClientRect()
      // A row that holds the title over a full-width banner stays either way
      const rowRoom = row && next && row.height > 0 && !titleRowStaysRef.current ? next.top - row.top : 0
      const bottomOnLoad = rect.bottom + window.scrollY - rowRoom
      setQuickRowNeeded(bottomOnLoad > window.innerHeight)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check) }
    check()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // Layout moves without a scroll too: a gift tray opening, the page settling
    const resize = new ResizeObserver(schedule)
    resize.observe(document.body)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      resize.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
    // The bar is only in the DOM once the bag has items, so start again then
  }, [hasItems])
  // V3: the top row and its button always, beside the summary's own button
  const bothCtas = checkoutCta === 'v3'
  const showQuickRow = hasItems && ((checkoutCta === 'v2' && quickRowNeeded) || bothCtas)
  /* Desktop, Full Width below My Bag: the title can't sit in the bag's
     column with a banner across both columns under it, so it moves up into
     the quick checkout row, as in V2: the title alone, with the bag
     column's spacing under it, unless V2 adds its button. */
  const titleRowForBanner = messagingPosition === 'full' && !messagingAbove && messagingSlot !== null && hasItems
  titleRowStaysRef.current = titleRowForBanner
  const showTopRow = showQuickRow || titleRowForBanner
  // The slot inside the bag's column: Left Column on desktop, and on mobile
  // always (the width choice is a desktop one)
  const sectionMessaging =
    messagingPosition === 'left' ? messagingSlot
    : messagingSlot ? <div className={styles.messagingMobileOnly}>{messagingSlot}</div>
    : null
  // Desktop's Left Column has no above/below: always under the My Bag title.
  // Mobile still follows the location setting.
  const leftColumnBanner = messagingPosition === 'left' && messagingSlot !== null
  const sectionAbove = leftColumnBanner
    ? <div className={styles.messagingMobileOnly}>{messagingSlot}</div>
    : sectionMessaging
  const sectionBelow = !messagingAbove
    ? sectionMessaging
    : leftColumnBanner
      ? <div className={styles.messagingDesktopOnly}>{messagingSlot}</div>
      : null
  const [promoCode,    setPromoCode]    = useState('')
  const [promoApplied, setPromoApplied] = useState(false)
  // The promo field folds away under its question until asked for
  const [promoOpen,    setPromoOpen]    = useState(false)
  const [appliedCode,  setAppliedCode]  = useState('')

  const handleApplyPromo = () => {
    if (promoCode.trim()) {
      setAppliedCode(promoCode.trim().toUpperCase())
      setPromoApplied(true)
    }
  }

  const handleRemovePromo = () => {
    setPromoApplied(false)
    setAppliedCode('')
    setPromoCode('')
  }

  const carouselRef = useRef<HTMLDivElement>(null)
  const scrollCarousel = (dir: 'prev' | 'next') => {
    carouselRef.current?.scrollBy({ left: dir === 'next' ? 220 : -220, behavior: 'smooth' })
  }

  const totalOriginalValue = items.reduce((sum, item) => sum + (item.originalPrice ?? item.price), 0)
  const savings    = totalOriginalValue - subtotal
  // Only a flow that asks here can charge here.
  const shippingCost   = flowConfig.shipping === 'cart' ? SHIPPING_COST_CENTS[selectedShipping] : 0
  /* A markdown is a promotional discount too, so it lands on the same line
     rather than inventing a second one; the coupon adds to it when both are
     on. Zero whenever nothing in the bag carries an original price. */
  const saleDiscount   = promotionalDiscount(items)
  const couponDiscount = promoApplied ? Math.round(subtotal * 0.20) : 0
  const discountAmount = couponDiscount + saleDiscount
  const orderTotal     = subtotal + giftTotal + shippingCost - discountAmount

  return (
    <div className={styles.page}>
      <Header variant="white" brand={brand} navLinks={navLinks} topline={topline} />

      <main id="main-content">
        <div className={styles.pageInner}>
        {/* <ProgressSteps /> */}

        {/* Messaging slot, Full Width (desktop): across both columns, above
            the My Bag title, or below it */}
        {messagingPosition === 'full' && messagingAbove && messagingSlot && (
          <div className={`${styles.messagingDesktopOnly} ${styles.messagingFullWidth}`}>{messagingSlot}</div>
        )}

        {/* Desktop only. V2, where the summary's button starts below the
            fold: quick checkout — the My Bag title moves up into this row,
            with the button beside it in the page's columns. Static, so no
            sticky bar on desktop. Also the title's home over a Full Width
            banner below My Bag, with the button hidden unless V2 shows it.
            The bag's own title then shows on mobile only, so there is one
            title on screen either way. */}
        {showTopRow && (
          <div
            ref={quickRowRef}
            className={`${styles.quickCheckout} ${showQuickRow ? '' : styles.quickCheckoutTitleOnly}`}
          >
            <div className={styles.quickCheckoutLead}>
              <h1 className={styles.bagTitle}>
                My Bag{' '}
                <span className={styles.bagCount}>
                  ( {items.length} {items.length === 1 ? 'item' : 'items'} )
                </span>
              </h1>
              {/* The checkout reminder under the title, with the top button */}
              {showQuickRow && ctaReminder}
            </div>
            {/* Hidden while the summary's own button is fully on screen, so
                the two are never seen at once. Hidden rather than removed, so
                the row keeps its height and nothing below it jumps. */}
            {showQuickRow && (
              <div
                className={summaryCtaInView && !bothCtas ? styles.quickCheckoutCtaHidden : undefined}
                inert={summaryCtaInView && !bothCtas}
              >
                <Button variant="add-to-cart" href={checkoutHref} className={styles.checkoutButton}>
                  Continue to Checkout
                </Button>
              </div>
            )}
          </div>
        )}
        {messagingPosition === 'full' && !messagingAbove && messagingSlot && (
          <div className={`${styles.messagingDesktopOnly} ${styles.messagingFullWidth}`}>{messagingSlot}</div>
        )}

        <div className={styles.layout}>

          {/* ── Left: My Bag ─────────────────────────────────────── */}
          <section className={styles.bagSection} aria-labelledby="bag-heading">
            {/* Messaging slot, above the My Bag title: in the bag's column on
                desktop (Left Column), and always on mobile */}
            {messagingAbove && sectionAbove}
            <h1
              id="bag-heading"
              className={`${styles.bagTitle} ${showTopRow ? styles.bagTitleMobileOnly : ''}`}
            >
              My Bag{' '}
              <span className={styles.bagCount}>
                ( {items.length} {items.length === 1 ? 'item' : 'items'} )
              </span>
            </h1>

            {/* Mobile, when set to Inline Top: the checkout button under the
                My Bag title, in place of the sticky bar. With the Order
                Total line above it when that is switched on. */}
            {mobileCtaInline && items.length > 0 && (
              <div className={styles.inlineCheckout}>
                {showStickyTotal && (
                  <div className={`${styles.summaryTotal} ${styles.stickyCheckoutMobileTotal}`}>
                    <span className={styles.totalLabel}>Order Total:</span>
                    <span className={styles.totalValue}>{formatPrice(orderTotal)}</span>
                  </div>
                )}
                {ctaReminder}
                <Button variant="add-to-cart" href={checkoutHref} className={styles.checkoutButton}>
                  Continue to Checkout
                </Button>
              </div>
            )}

            {/* Messaging slot, below the My Bag title: in the bag's column on
                desktop (Left Column), and always on mobile */}
            {sectionBelow}

            <div className={styles.cartItems}>
              {items.map(item => (
                <CartItemRow
                  key={item.id}
                  item={item}
                  onRemove={removeItem}
                  icons={icons}
                  giftOptions={giftOptionsFor(item)}
                  designs={giftDesigns}
                  onSelectGift={handleSelectGift}
                  onRemoveGift={handleRemoveGift}
                  showWarranty={SHOW_ITEM_WARRANTY && features.warranty}
                  onToggleWarranty={toggleWarranty}
                  cartNoteVariant={readCartNoteVariant(searchParams)}
                />
              ))}
            </div>

          </section>

          {/* ── Left: Upsell Carousel ─────────────────────────────── */}
          {SHOW_UPSELL_CAROUSEL && (
          <section className={styles.upsellSection} aria-labelledby="upsell-heading">
            <div className={styles.upsellHeader}>
              <h2 id="upsell-heading" className={styles.sectionTitle}>Get Everything You Need</h2>
              <div className={styles.upsellArrows}>
                <button
                  type="button"
                  className={`${styles.arrowButton} ${styles.arrowPrev}`}
                  onClick={() => scrollCarousel('prev')}
                  aria-label="Scroll left"
                >
                  <icons.ArrowIcon size={24} />
                </button>
                <button
                  type="button"
                  className={styles.arrowButton}
                  onClick={() => scrollCarousel('next')}
                  aria-label="Scroll right"
                >
                  <icons.ArrowIcon size={24} />
                </button>
              </div>
            </div>

            <div className={styles.upsellCarousel} ref={carouselRef}>
              {UPSELL_PRODUCTS.map(product => (
                <UpsellCard key={product.id} product={product} icons={icons} />
              ))}
            </div>
          </section>
          )}

          {/* ── Right Column — before continueShoppingRow in DOM so it appears
               between upsell and "Continue Shopping" on mobile, while
               grid-area places it in the right column on desktop ─────── */}
          <aside className={styles.rightCol}>

            {/* Shipping Options — Phase 1 only; Phases 2 and 3 ask at checkout.
                The shared component in its recommended Christmas design; the
                cart keeps the chosen method, since the total depends on it. */}
            {flowConfig.shipping === 'cart' && (
            <div className={styles.shippingSection} style={shippingFontVars}>
              <ShippingOptions
                brand={brand}
                title="Shipping Options"
                showShipTo="mobile"
                compact
                showProtection={false}
                methods={shippingMethods}
                selectedMethodId={selectedShipping}
                onMethodChange={(id) => setSelectedShipping(id as CartShippingId)}
              />
            </div>
            )}

            {/* Order Summary */}
            <section ref={summaryRef} className={styles.orderSummary} aria-labelledby="summary-heading">
              <h2 id="summary-heading" className={styles.sectionTitle}>Order Summary</h2>

              {/* The checkout's promo control, inside the card and above the
                  figures it changes — not a separate accordion above it. */}
              <div className={`${checkoutStyles.promoRow} ${styles.cartPromoRow}`}>
                {/* Collapsed by default: the question opens the field. Once a
                    code is applied, the applied code always shows. */}
                <button
                  type="button"
                  className={`${checkoutStyles.promoQuestion} ${styles.promoToggle}`}
                  onClick={() => setPromoOpen(open => !open)}
                  aria-expanded={promoOpen || promoApplied}
                  aria-controls="cart-promo-field"
                  disabled={promoApplied}
                >
                  <icons.CouponIcon size={16} />
                  Have a promo code?
                  {!promoApplied && (
                    <span className={promoOpen ? styles.promoChevronOpen : styles.promoChevron} aria-hidden="true">
                      <icons.ChevronIcon size={16} />
                    </span>
                  )}
                </button>
                {!promoOpen && !promoApplied ? null : promoApplied ? (
                  <div className={checkoutStyles.promoAppliedWrap}>
                    <div className={checkoutStyles.appliedPromoBox}>
                      <span className={checkoutStyles.appliedPromoIcon}>
                        <icons.CouponIcon size={16} />
                      </span>
                      <span className={checkoutStyles.appliedPromoCode}>{appliedCode}</span>
                      <button
                        type="button"
                        className={checkoutStyles.removePromoBtn}
                        onClick={handleRemovePromo}
                        aria-label="Remove promo code"
                      >
                        <icons.XIcon size={16} />
                      </button>
                    </div>
                    <p className={checkoutStyles.promoSuccessMsg}>You saved 20% with this coupon.</p>
                  </div>
                ) : (
                  <div id="cart-promo-field" className={checkoutStyles.storeCreditRow}>
                    <div className={checkoutStyles.storeCreditInput}>
                      <input
                        type="text"
                        autoFocus
                        placeholder="Promo code"
                        value={promoCode}
                        onChange={e => setPromoCode(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleApplyPromo()}
                        className={checkoutStyles.input}
                        aria-label="Promo code"
                      />
                    </div>
                    <Button
                      variant="primary"
                      className={checkoutStyles.applyButton}
                      onClick={handleApplyPromo}
                    >
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              <div className={styles.summaryRows}>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Subtotal:</span>
                  <span className={styles.summaryValue}>{formatPrice(subtotal)}</span>
                </div>
                {giftTotal > 0 && (
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>Gift packaging:</span>
                    <span className={styles.summaryValue}>{formatPrice(giftTotal)}</span>
                  </div>
                )}
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Shipping:</span>
                  <span className={styles.summaryValueBold}>
                    {flowConfig.shipping === 'cart'
                      ? (selectedShipping === 'free' ? 'Free' : formatPrice(shippingCost))
                      : 'Calculated at checkout'}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>Promotional Discounts:</span>
                    <span className={styles.summaryDiscountValue}>
                      <icons.CouponIcon size={24} color="var(--colors-success)" />
                      −{formatPrice(discountAmount)}
                    </span>
                  </div>
                )}
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Tax:</span>
                  <span className={styles.summaryValueBold}>Calculated at checkout</span>
                </div>
              </div>

              <div className={styles.summaryDivider} />

              <div className={styles.summaryTotal}>
                <span className={styles.totalLabel}>Order Total:</span>
                <span className={styles.totalValue}>{formatPrice(orderTotal)}</span>
              </div>

              {/* The sticky bar stands in for this button until it scrolls
                  into place. */}
              <Button variant="add-to-cart" href={checkoutHref} className={styles.checkoutButton}>
                Continue to Checkout
              </Button>

              {savings > 0 && (
                <p className={styles.savingsNote}>You're saving {formatPrice(savings)} on this order!</p>
              )}

              {/* One page per flow shows these — here when there is a cart
                  page, on checkout when there is not. */}
              {flowConfig.usps === 'cart' && (
                <Usps icons={icons} showWarranty={features.warranty} />
              )}
            </section>

          </aside>

          {/* ── Left: Continue Shopping — after aside so it appears last on
               mobile; grid-area places it in the left column on desktop ── */}
          {SHOW_CONTINUE_SHOPPING && (
            <div className={styles.continueShoppingRow}>
              <Link href={`/${brand}/category`} className={styles.continueShoppingLink}>
                Continue Shopping
              </Link>
            </div>
          )}

        </div>
        </div>
      </main>

      {/* The CTA rides the bottom of the screen while the summary's button is
          below the fold, full width. Mobile: as the floating cart's footer
          (same padding, same rule above it, no totals). Desktop: the Order
          Total on the left, the button on the right, in the page's columns.
          Hidden (and inert) once the summary's button reaches it. */}
      {items.length > 0 && (
        <div
          ref={stickyRef}
          className={`${styles.stickyCheckout} ${checkoutCta !== 'v1' ? styles.stickyCheckoutMobileOnly : ''} ${mobileCtaInline ? styles.stickyCheckoutDesktopOnly : ''} ${summaryCtaReached || typing ? styles.stickyCheckoutHidden : ''}`}
          inert={summaryCtaReached || typing}
        >
          <div className={styles.stickyCheckoutInner}>
            {/* Mobile only, when switched on: the summary's own Order Total
                line, label on the left and amount on the right */}
            {showStickyTotal && (
              <div className={`${styles.summaryTotal} ${styles.stickyCheckoutMobileTotal}`}>
                <span className={styles.totalLabel}>Order Total:</span>
                <span className={styles.totalValue}>{formatPrice(orderTotal)}</span>
              </div>
            )}
            {/* Desktop: the total beside the button, in paragraph3 as the
                summary's own Order Total line, with the reminder under it.
                Mobile: the reminder alone, over the button. */}
            <div className={styles.stickyCheckoutLead}>
              <p className={`${styles.totalLabel} ${styles.stickyCheckoutTitle}`}>
                Order Total: {formatPrice(orderTotal)}
              </p>
              {ctaReminder}
            </div>
            <Button variant="add-to-cart" href={checkoutHref} className={styles.checkoutButton}>
              Continue to Checkout
            </Button>
          </div>
        </div>
      )}

      {/* Item and packaging are both settled by the time this opens, so either
          panel goes straight to the fields — no item step, no picker. */}
      {giftDraft && draftOption && draftItem && (
        giftingVariant !== 'v1' ? (
          <GiftPanel
            icons={{ ...giftingIcons, WarningIcon: icons.WarningIcon }}
            option={draftOption}
            eligibleItems={[]}
            selectedItem={{ id: draftItem.id, name: draftItem.name, imageUrl: draftItem.image }}
            designs={giftDesigns}
            draft={{
              optionId: giftDraft.optionId,
              itemId:   giftDraft.itemId,
              history:  ['config'],
              note:     giftDraft.note,
              design:   giftDraft.design,
              pname:    giftDraft.pname,
              photo:    giftDraft.photo,
            }}
            onDraftChange={next => setGiftDraft({
              itemId: next.itemId ?? giftDraft.itemId,
              optionId: next.optionId,
              note: next.note, design: next.design, pname: next.pname, photo: next.photo,
            })}
            onAddToBag={saveGiftDraft}
            onClose={closeGiftDraft}
            onGenerateNote={generateGiftNote}
          />
        ) : (
          <GiftingDrawer
            icons={giftingIcons}
            designs={giftDesigns}
            option={draftOption}
            item={{ id: draftItem.id, name: draftItem.name, imageUrl: draftItem.image }}
            note={giftDraft.note}
            design={giftDraft.design}
            pname={giftDraft.pname}
            photo={giftDraft.photo}
            onNoteChange={note => setGiftDraft(d => d && ({ ...d, note }))}
            onDesignChange={design => setGiftDraft(d => d && ({ ...d, design }))}
            onNameChange={pname => setGiftDraft(d => d && ({ ...d, pname }))}
            onPhotoChange={photo => setGiftDraft(d => d && ({ ...d, photo }))}
            onAddToBag={saveGiftDraft}
            onClose={closeGiftDraft}
            onGenerateNote={generateGiftNote}
          />
        )
      )}

      <CheckoutFooter brand={brand as BrandKey} />
    </div>
  )
}

// ─── Export ────────────────────────────────────────────────────────────────────

export default function CartPageClient() {
  return <CartPageInner />
}
