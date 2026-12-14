'use client'

import { useEffect, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import { usePathname } from 'next/navigation'
import { Header } from '../_components/Header'
import { Footer } from '../_components/Footer'
import { toQuickAddProduct } from '../_components/ProductCard'
import { ProductImageCarousel } from '../_components/ProductImageCarousel'
import { QuickAddPanelContent } from '../_components/QuickAddPanel/QuickAddPanelContent'
import { useNestedItems } from '../_components/NestedItems/useNestedItems'
import type { QuickAddFormValues, QuickAddProduct } from '../_components/QuickAddPanel'
import { formatPrice } from '../_components/ProductOptions/format'
import { getBrandFromPathname } from '../_config/brands'
import { prefixFooterColumns, prefixNavLinks, withBrandPrefix } from '../_config/brandPaths'
import { CHAIN_LENGTHS, DEFAULT_CHAIN_LENGTH, MAX_ENGRAVE_CHARS, materialSwatchesFor } from '../_config/products'
import type { MaterialSwatch } from '../_config/products'
import { DEFAULT_FOOTER_COLUMNS, DEFAULT_NAV_LINKS, DEFAULT_TOPLINE } from '../_config/siteContent'
import { getBrandProducts } from '../../../data/products/getBrandProducts'
import type { ProductItem } from '../../../data/products'
import { ProductForm, rebuiltCrossedPrice } from '../product/ProductDetailPageClient'
import * as oalIcons from '@/src/components/icons/oal'
import * as mnnIcons from '@/src/components/icons/mnn'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons from '@/src/components/icons/ib'
import styles from './price-subtotal.module.css'

// Brand-scoped icons — resolved at runtime per the icon rules (never hardcode a brand).
const BRAND_ICONS = {
    oal: oalIcons, mnn: mnnIcons, tgr: tgrIcons, lal: lalIcons, ib: ibIcons,
} as const

type Mode = 'current' | 'new'
type Variant = 'pdp' | 'quickAdd' | 'edit'

// The demo puts the product on sale. Catalog's crossed-out price sits one unit
// under the one production rebuilds from the rounded percentage — the mismatch
// the request is about.
const DISCOUNT = 25
const catalogCrossedFor = (selling: number) => rebuiltCrossedPrice(selling, DISCOUNT) - 100

// The product page's own option names, so the panels ask for the same selections
const METAL_OPTION = 'Metal Type'
const INSCRIPTION_OPTION = 'Inscription'
const CHAIN_LENGTH_OPTION = 'Chain Length'
const COUNT_OPTION = 'Number of inscriptions'

// The "Nested products in quick add" Show / Hide toggle — off for now; set to
// true to bring it back. While it is off, quick add shows no nested products.
const NESTED_TOGGLE = false

// The option price adjustment: every inscription after the first costs this, in cents
const PER_INSCRIPTION = 2500
const INSCRIPTION_COUNTS = [1, 2, 3, 4]
const inscriptionName = (index: number) => (index === 0 ? INSCRIPTION_OPTION : `${INSCRIPTION_OPTION} ${index + 1}`)

const FRAMES: { variant: Variant; title: string; tag?: string; current: string; next: string }[] = [
    {
        variant: 'pdp',
        title: 'Product page',
        current: 'The main price moves with the option and its crossed-out price is recalculated. The subtotal shows a crossed-out price.',
        next: 'The main price stays at Catalog’s values. The subtotal shows only the price to pay.',
    },
    {
        variant: 'quickAdd',
        title: 'Cart panel — quick add',
        current: 'The header price moves with the option. There is no subtotal.',
        next: 'The header price stays at Catalog’s values. A subtotal row sits above Add to Bag.',
    },
    {
        variant: 'edit',
        title: 'Cart panel — edit item',
        tag: 'Not confirmed in the ticket',
        current: 'The price moves with the option. There is no subtotal.',
        next: 'The price stays at Catalog’s values. A subtotal row sits above Cancel and Update.',
    },
]

const noop = () => {}

// The cart panel's own form (Quick Add / Edit), rendered inline instead of in the panel.
/**
 * New state: an arrow in the margin beside a panel frame, pointing at its
 * Subtotal row — the line this change adds. It follows the row as the form
 * grows (more inscriptions).
 */
function SubtotalPointer({ Icon }: { Icon: ComponentType<{ size?: number }> }) {
    const ref = useRef<HTMLSpanElement>(null)
    const [top, setTop] = useState<number | null>(null)

    useEffect(() => {
        const wrap = ref.current?.parentElement
        if (!wrap) return
        const place = () => {
            const row = wrap.querySelector('[data-subtotal-row]')
            if (!row) return setTop(null)
            const r = row.getBoundingClientRect()
            setTop(r.top + r.height / 2 - wrap.getBoundingClientRect().top)
        }
        place()
        const observer = new ResizeObserver(place)
        observer.observe(wrap)
        return () => observer.disconnect()
    }, [])

    return (
        <span
            ref={ref}
            className={styles.pointer}
            style={top === null ? { visibility: 'hidden' } : { top }}
            aria-hidden="true"
        >
            <Icon size={32} />
        </span>
    )
}

function PanelMockup({ mode, variant, brand, product, swatches, defaultMetal, nestedItems, showNested }: {
    mode: Mode
    variant: 'quickAdd' | 'edit'
    brand: string
    /** The product page's "Your Stack Starts Here" items, offered above the CTA when shown. */
    nestedItems: QuickAddProduct[]
    showNested: boolean
    product: ProductItem
    swatches: MaterialSwatch[]
    defaultMetal: string
}) {
    // A metal is a product of its own: picking one switches to that product's
    // Catalog prices. Only the number of inscriptions is a price adjustment.
    const priceOf = (key: string | undefined) => (product.priceInCents ?? 0) + (swatches.find((s) => s.key === key)?.priceOffset ?? 0)

    // The edit panel opens on an item already in the bag: the same metal as the
    // other frames, so all three start on one price — inscribed.
    const [initialValues] = useState<QuickAddFormValues>(() => {
        const selectedOptions: Record<string, string> = variant === 'edit'
            ? {
                [METAL_OPTION]: defaultMetal,
                [COUNT_OPTION]: '1',
                [INSCRIPTION_OPTION]: 'Sofia',
                [CHAIN_LENGTH_OPTION]: DEFAULT_CHAIN_LENGTH,
            }
            : { [METAL_OPTION]: defaultMetal, [COUNT_OPTION]: '1', [CHAIN_LENGTH_OPTION]: DEFAULT_CHAIN_LENGTH }
        return { selectedOptions, names: [] }
    })
    // The form's own picks, mirrored here: they shape the product it is given
    const [metal, setMetal] = useState(defaultMetal)
    const [count, setCount] = useState(1)
    const selling = priceOf(metal)
    const toPay = selling + (count - 1) * PER_INSCRIPTION

    // Nested products — the same section as the product page; a ticked item
    // joins the subtotal and the CTA's count, as it does there.
    const nested = useNestedItems(brand, nestedItems)
    const stagedCount = showNested ? nested.stagedCount : 0
    const addLabel = stagedCount === 0 ? 'Add to Bag' : `Add ${1 + stagedCount} Items to bag`

    const panelProduct: QuickAddProduct = {
        ...toQuickAddProduct(product),
        price: selling,
        salePrice: mode === 'new' ? catalogCrossedFor(selling) : rebuiltCrossedPrice(toPay, DISCOUNT),
        engraving: 'fields',
        ribbons: [`${DISCOUNT}% Off`],
        options: [
            {
                name: METAL_OPTION,
                type: 'swatch',
                showPrices: true,
                // Relative to the metal picked, so each swatch shows its own full price
                values: swatches.map((s) => ({ label: s.label, value: s.key, color: s.color, price: priceOf(s.key) - selling })),
            },
            {
                name: COUNT_OPTION,
                type: 'dropdown',
                values: INSCRIPTION_COUNTS.map((n) => ({
                    label: n === 1 ? '1' : `${n} (+${formatPrice((n - 1) * PER_INSCRIPTION)})`,
                    value: String(n),
                    price: (n - 1) * PER_INSCRIPTION,
                })),
            },
            ...Array.from({ length: count }, (_, i) => ({
                name: inscriptionName(i),
                type: 'text-input' as const,
                maxLength: MAX_ENGRAVE_CHARS,
                placeholder: 'e.g. Sofia',
            })),
            { name: CHAIN_LENGTH_OPTION, type: 'dropdown', values: CHAIN_LENGTHS.map((len) => ({ label: len, value: len })) },
        ],
    }

    return (
        <QuickAddPanelContent
            product={panelProduct}
            ctaLabel={variant === 'edit' ? 'Update Item' : addLabel}
            afterOptions={showNested ? nested.ui : undefined}
            subtotalExtra={showNested ? nested.nestedTotal : 0}
            showViewDetails={variant === 'quickAdd'}
            mode={variant === 'edit' ? 'edit' : 'add'}
            embedded
            initialValues={initialValues}
            onChange={(values) => {
                setMetal(values.selectedOptions[METAL_OPTION] ?? defaultMetal)
                setCount(Number(values.selectedOptions[COUNT_OPTION]) || 1)
            }}
            onAdd={noop}
            onDone={noop}
            catalogPricing={mode === 'new'}
        />
    )
}

export default function PriceSubtotalPage() {
    const brand = getBrandFromPathname(usePathname())
    const [mode, setModeState] = useState<Mode>('current')

    // Keep the chosen state when the theme switcher navigates to another brand.
    useEffect(() => {
        if (sessionStorage.getItem('price-subtotal-mode') === 'new') setModeState('new')
    }, [])

    // Quick add only: the product page's nested products, above its CTA
    const [showNested, setShowNested] = useState(NESTED_TOGGLE)

    const setMode = (value: Mode) => {
        sessionStorage.setItem('price-subtotal-mode', value)
        setModeState(value)
    }

    // Product 1 — the same product as /{brand}/product/1
    const catalog = getBrandProducts(brand)
    const product = catalog.find((p) => p.id === 1) ?? catalog[0]
    const swatches = materialSwatchesFor(product)
    const defaultMetal = product.defaultSwatchKey ?? 'vermeil'
    // Catalog's selling price: the product as it opens, in its default metal
    const selling = (product.priceInCents ?? 0) + (swatches.find((s) => s.key === defaultMetal)?.priceOffset ?? 0)
    // The product page's gallery, as its mobile layout swipes it: the packshot first
    const galleryImages = [
        product.image,
        ...(product.hoverImage ? [product.hoverImage] : []),
        ...(product.galleryImages ?? []).map((g) => g.src),
    ]
    const modelImages = [
        ...(product.hoverImage && product.hasModelImage !== false ? [product.hoverImage] : []),
        ...(product.galleryImages ?? []).filter((g) => g.onModel).map((g) => g.src),
    ]
    // The inline nested item, as on the product page: one other catalog item
    const nestedItems = catalog.filter((p) => p.id !== product.id).slice(0, 1).map(toQuickAddProduct)

    const navLinks = prefixNavLinks(brand, DEFAULT_NAV_LINKS)
    const footerColumns = prefixFooterColumns(brand, DEFAULT_FOOTER_COLUMNS)
    const topline = {
        ...DEFAULT_TOPLINE,
        helpHref: withBrandPrefix(brand, DEFAULT_TOPLINE.helpHref),
        trackHref: withBrandPrefix(brand, DEFAULT_TOPLINE.trackHref),
        contactHref: withBrandPrefix(brand, DEFAULT_TOPLINE.contactHref),
    }

    return (
        <div className={styles.page}>
            <Header variant="white" brand={brand} navLinks={navLinks} topline={topline} />

            <main id="main-content" className={styles.content}>
                <header className={styles.intro}>
                    <h1 className={styles.pageTitle}>Price and subtotal</h1>
                    <p className={styles.introText}>
                        Catalog sends {formatPrice(catalogCrossedFor(selling))} crossed-out, {formatPrice(selling)} selling
                        and {DISCOUNT}% off for this product. Each inscription after the first
                        adds {formatPrice(PER_INSCRIPTION)}. Change the number of inscriptions in a frame, then switch
                        between Current and New to see what moves.
                    </p>
                </header>

                <div className={styles.toggleBar}>
                    <div className={styles.toggle} role="radiogroup" aria-label="Design state">
                        {(['current', 'new'] as const).map((value) => (
                            <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={mode === value}
                                className={`${styles.toggleBtn} ${mode === value ? styles.toggleBtnActive : ''}`}
                                onClick={() => setMode(value)}
                            >
                                {value === 'current' ? 'Current' : 'New'}
                            </button>
                        ))}
                    </div>
                    {NESTED_TOGGLE && (
                    <div className={styles.toggle} role="radiogroup" aria-label="Nested products in quick add">
                        <span className={styles.toggleLabel} aria-hidden="true">Nested products in quick add</span>
                        {([true, false] as const).map((value) => (
                            <button
                                key={String(value)}
                                type="button"
                                role="radio"
                                aria-checked={showNested === value}
                                className={`${styles.toggleBtn} ${showNested === value ? styles.toggleBtnActive : ''}`}
                                onClick={() => setShowNested(value)}
                            >
                                {value ? 'Show' : 'Hide'}
                            </button>
                        ))}
                    </div>
                    )}
                </div>

                <div className={styles.frames}>
                    {FRAMES.map((frame) => (
                        <section key={frame.variant} className={styles.frameWrap} aria-label={frame.title}>
                            {mode === 'new' && frame.variant !== 'pdp' && <SubtotalPointer Icon={BRAND_ICONS[brand].ArrowIcon} />}
                            <div className={styles.frameCaption}>
                                <h2 className={styles.frameTitle}>{frame.title}</h2>
                                {frame.tag && <span className={styles.frameTag}>{frame.tag}</span>}
                            </div>
                            <p className={styles.frameNote}>{mode === 'current' ? frame.current : frame.next}</p>
                            <div className={styles.frame}>
                                {frame.variant === 'pdp' ? (
                                    <>
                                    <ProductImageCarousel images={galleryImages} modelImages={modelImages} livePreviewRibbons={[`${DISCOUNT}% Off`]} />
                                    <div className={styles.pdp}>
                                        <ProductForm
                                            brand={brand}
                                            product={product}
                                            icons={BRAND_ICONS[brand]}
                                            nestedItems={nestedItems}
                                            onAddToBag={noop}
                                            pricing={{ mode, catalogCrossed: catalogCrossedFor, discount: DISCOUNT, perInscription: PER_INSCRIPTION }}
                                        />
                                    </div>
                                    </>
                                ) : (
                                    <div className={styles.panel}>
                                        <PanelMockup
                                            mode={mode}
                                            variant={frame.variant}
                                        brand={brand}
                                        nestedItems={nestedItems}
                                        showNested={showNested && frame.variant === 'quickAdd'}
                                            product={product}
                                            swatches={swatches}
                                            defaultMetal={defaultMetal}
                                        />
                                    </div>
                                )}
                            </div>
                        </section>
                    ))}
                </div>
            </main>

            <Footer columns={footerColumns} />
        </div>
    )
}
