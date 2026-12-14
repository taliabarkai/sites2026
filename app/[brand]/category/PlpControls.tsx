'use client'

// The V1 filter logic, shared by every category page that uses it:
//   /category/v1 (Best Sellers), /category/t3 (Shop the Look),
//   /category/t4 (New In), /category/t5 (Sale)
//
//   usePlpControls  — filter, sort, image view and grid state + the filtered list
//   PlpToolbar      — the sticky bar: Filters · Product/Model view · grid size
//                     (options turn parts off — /category/v5 and its compare page)
//   PlpCurrentToolbar — the live site's bar, for side-by-side comparison
//   PlpGridCard     — a ProductCard wired to the current view and grid
//
// Pages render their own header and extras (banners, carousels, promo tiles)
// around these; the grid classes come from PlpVariant.module.css.

import { useMemo, useState, type ReactNode } from 'react'
import { ProductCard, toQuickAddProduct } from '../_components/ProductCard'
import { DEFAULT_PRODUCT_SWATCHES } from '../_config/products'
import type { ProductItem } from '../../../data/products'
import type { BrandKey } from '../_config/brands'
import { tgrRatingProps } from './tgrProductRatings'
import type { MaterialKey, SortKey } from './CategoryFilterPanel'
import * as oalIcons from '@/src/components/icons/oal'
import * as mnnIcons from '@/src/components/icons/mnn'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons  from '@/src/components/icons/ib'
import styles from './PlpVariant.module.css'

const BRAND_ICONS = {
  oal: oalIcons, mnn: mnnIcons, tgr: tgrIcons, lal: lalIcons, ib: ibIcons,
} as const

// ─── Filtering ────────────────────────────────────────────────────────────────

/** Name-based material matching — the catalog has no material field yet. */
const MATERIAL_MATCHERS: Record<MaterialKey, RegExp> = {
  'stainless-steel':   /stainless/i,
  'sterling-silver':   /silver/i,
  'gold-vermeil':      /(?<!rose )gold vermeil/i,
  'gold-plated':       /(?<!rose )gold plat/i,
  'yellow-gold':       /\b(10|14|18)k gold\b(?! plat)/i,
  'rose-gold-vermeil': /rose gold vermeil/i,
  'rose-gold-plating': /rose gold plat/i,
  'rose-gold':         /rose gold/i,
  'white-gold':        /white gold/i,
  'mixed-metals':      /mixed metal/i,
  'lab-diamond':       /diamond|moissanite/i,
  'gemstones':         /birthstone|gemstone|emerald|enamel/i,
  'pearls':            /pearl/i,
}

const priceOf = (p: ProductItem) => p.priceInCents ?? (Number((p.price ?? '').replace(/[^0-9.]/g, '')) * 100 || 0)

export function filterAndSortProducts(list: ProductItem[], materials: Set<MaterialKey>, sortKey: SortKey): ProductItem[] {
  let out = list
  if (materials.size > 0) {
    const matchers = [...materials].map((k) => MATERIAL_MATCHERS[k])
    out = out.filter((p) => matchers.some((re) => re.test(p.name)))
  }
  if (sortKey === 'price-asc')  out = [...out].sort((a, b) => priceOf(a) - priceOf(b))
  if (sortKey === 'price-desc') out = [...out].sort((a, b) => priceOf(b) - priceOf(a))
  return out
}

// ─── State ────────────────────────────────────────────────────────────────────

export type ImageView = 'product' | 'model'
export type MobileCols = 1 | 2 | 3

export function usePlpControls(products: ProductItem[]) {
  const [view, setView] = useState<ImageView>('product')
  const [mobileCols, setMobileCols] = useState<MobileCols>(2)
  const [desktopDense, setDesktopDense] = useState(false)

  const [activeMaterials, setActiveMaterials] = useState<Set<MaterialKey>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey>('featured')
  const [filterPanelOpen, setFilterPanelOpen] = useState(false)

  const toggleMaterial = (key: MaterialKey) => {
    setActiveMaterials((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }
  const clearAllMaterials = () => setActiveMaterials(new Set())

  const filtered = useMemo(
    () => filterAndSortProducts(products, activeMaterials, sortKey),
    [products, activeMaterials, sortKey],
  )

  /** The grid's classes for the current column choice and image view. */
  const gridClassName = [
    styles.grid,
    mobileCols === 1 && styles.gridMobile1,
    mobileCols === 3 && styles.gridMobile3,
    desktopDense && styles.gridDesktopDense,
    view === 'model' && styles.modelView,
  ].filter(Boolean).join(' ')

  return {
    view, setView,
    mobileCols, setMobileCols,
    desktopDense, setDesktopDense,
    activeMaterials, toggleMaterial, clearAllMaterials,
    sortKey, setSortKey,
    filterPanelOpen, setFilterPanelOpen,
    filtered,
    gridClassName,
  }
}

export type PlpControls = ReturnType<typeof usePlpControls>

// ─── Toolbar ──────────────────────────────────────────────────────────────────

/**
 * The V1 sticky bar. Filters on the left; the image view and grid size on the
 * right on desktop. `extra` sits beside the Filters button (desktop only) —
 * for a page's own design-preview control.
 *
 * Options (all on for V1; /category/v5 turns them off by default):
 *   thirdFeed   — the images-only grid (3 columns mobile, 5 desktop). Without
 *                 it, mobile gets a 1 / 2 toggle and desktop no toggle at all.
 *   viewToggle  — the Product / Model View button
 *   viewStyle   — 'button': one action button naming the view a tap switches TO.
 *                 'segment': a Product | Model toggle like the grid one, pushed
 *                 right. Icons only below 390px; icon and text from 390px up,
 *                 where the bar slides sideways if the row runs out of room.
 *   filterLabel — "Filters" beside the icon on mobile too (desktop always has it)
 *   stacked     — below 390px: a full-width "Filters" row, then the view button
 *                 on the left and the grid toggle on the right. From 390px it
 *                 is one row again with the Filters icon only (word back on
 *                 desktop). Overrides filterLabel.
 */
export type PlpToolbarOptions = {
  thirdFeed?: boolean; viewToggle?: boolean; viewStyle?: 'button' | 'segment'; filterLabel?: boolean; stacked?: boolean
}

export function PlpToolbar({ brand, controls, extra, thirdFeed = true, viewToggle = true, viewStyle = 'button', filterLabel = false, stacked = false }: {
  brand: BrandKey; controls: PlpControls; extra?: ReactNode
} & PlpToolbarOptions) {
  const { FilterIcon, GridSingleIcon, GridDoubleIcon, GridTripleIcon, ProductViewIcon, ModelViewIcon } = BRAND_ICONS[brand]
  const { view, setView, mobileCols, setMobileCols, desktopDense, setDesktopDense, activeMaterials, setFilterPanelOpen } = controls
  const filterCount = activeMaterials.size

  // LAL is wall art — the second view is the piece in a room, not on a model.
  const modelViewLabel = brand === 'lal' ? 'Room View' : 'Model View'
  const modelShortLabel = brand === 'lal' ? 'Room' : 'Model'
  const btnClass = (on: boolean) => `${styles.segmentBtn} ${styles.iconBtn} ${on ? styles.segmentBtnOn : ''}`

  return (
    <div className={styles.toolbar}>
      <div className={`${styles.toolbarInner} ${stacked ? styles.toolbarStacked : ''}`} data-plp-toolbar>
        <button
          type="button"
          className={`${styles.ctl} ${stacked ? `${styles.filterBtn} ${styles.stackFilterBtn}` : filterLabel ? styles.filterBtnLabeled : styles.filterBtn}`}
          aria-label={filterCount > 0 ? `Filter and sort, ${filterCount} active` : 'Filter and sort'}
          onClick={() => setFilterPanelOpen(true)}
        >
          <FilterIcon size={22} />
          <span className={stacked ? styles.stackFilterLabel : filterLabel ? undefined : 'hidden md:inline'}>Filters</span>
          {filterCount > 0 && <span className={styles.badge}>{filterCount}</span>}
        </button>

        {extra && <div className="hidden md:flex">{extra}</div>}

        {/* An action button: label and icon name the view a click switches TO,
            not the one on screen. No aria-pressed — the label itself changes. */}
        {viewToggle && viewStyle === 'segment' && (
          <div role="group" aria-label="Image view" className={`${styles.segment} ${styles.pushRight} flex`}>
            {([
              ['product', 'Product', 'Product view', ProductViewIcon],
              ['model', modelShortLabel, modelViewLabel.replace('View', 'view'), ModelViewIcon],
            ] as const).map(([key, label, a11yLabel, Icon]) => (
              <button
                key={key}
                type="button"
                aria-label={a11yLabel}
                aria-pressed={view === key}
                className={`${styles.segmentBtn} ${styles.viewSegBtn} ${view === key ? styles.segmentBtnOn : ''}`}
                onClick={() => setView(key)}
              >
                <Icon size={18} />
                <span className={styles.viewSegLabel}>{label}</span>
              </button>
            ))}
          </div>
        )}

        {viewToggle && viewStyle === 'button' && (
        <button
          type="button"
          aria-label={view === 'model'
            ? 'Switch to product view'
            : `Switch to ${modelViewLabel.toLowerCase()}`}
          onClick={() => setView((v) => (v === 'model' ? 'product' : 'model'))}
          className={`${styles.ctl} ${styles.viewToggle}`}
        >
          {/* Jewelry brands: pendant necklace / person. LAL (wall art): frame / house. */}
          {view === 'model' ? <ProductViewIcon size={18} /> : <ModelViewIcon size={18} />}
          {view === 'model' ? 'Product View' : modelViewLabel}
        </button>
        )}

        {/* No Product / Model button: the grid toggle sits on the right (1 / 2 or
            1 / 2 / 3). With the view button it packs left, next to Filters. */}
        <div
          role="group"
          aria-label="Grid view"
          className={`${styles.segment} ${!viewToggle ? styles.pushRight : stacked ? styles.stackGridRight : ''} flex md:hidden`}
        >
          {([
            [1, '1 column', GridSingleIcon],
            [2, '2 columns', GridDoubleIcon],
            [3, '3 columns, images only', GridTripleIcon],
          ] as const).filter(([cols]) => thirdFeed || cols !== 3).map(([cols, label, Icon]) => (
            <button
              key={cols}
              type="button"
              aria-label={label}
              aria-pressed={mobileCols === cols}
              className={btnClass(mobileCols === cols)}
              onClick={() => setMobileCols(cols)}
            >
              <Icon size={18} />
            </button>
          ))}
        </div>

        {thirdFeed && (
        <div role="group" aria-label="Grid view" className={`${styles.segment} hidden md:flex`}>
          <button type="button" aria-label="4 columns" aria-pressed={!desktopDense} className={btnClass(!desktopDense)} onClick={() => setDesktopDense(false)}>
            <GridDoubleIcon size={18} />
          </button>
          <button type="button" aria-label="5 columns, images only" aria-pressed={desktopDense} className={btnClass(desktopDense)} onClick={() => setDesktopDense(true)}>
            <GridTripleIcon size={18} />
          </button>
        </div>
        )}
      </div>
    </div>
  )
}

/**
 * The live site's mobile bar, rebuilt for comparison: a full-width Filters
 * button, then the item count with a plain 1 / 2 column toggle beneath it,
 * all sticky under the header while the grid scrolls. The three controls are
 * outlined in red: this layout only exists for the comparison mockups, and the
 * outline points reviewers at what changes.
 */
export function PlpCurrentToolbar({ brand, controls, countLabel }: { brand: BrandKey; controls: PlpControls; countLabel: string }) {
  const { FilterIcon, GridSingleIcon, GridDoubleIcon } = BRAND_ICONS[brand]
  const { mobileCols, setMobileCols, activeMaterials, setFilterPanelOpen } = controls
  const filterCount = activeMaterials.size
  const btnClass = (on: boolean) => `${styles.plainIconBtn} ${on ? styles.plainIconBtnOn : ''}`

  return (
    // Sticky as one block, like the new bar: Filters, the count and the grid toggle.
    <div className={styles.toolbar}>
    <div className={styles.currentBar} data-plp-toolbar>
      <button
        type="button"
        className={`${styles.ctl} ${styles.currentFilterBtn} ${styles.currentHighlight}`}
        aria-label={filterCount > 0 ? `Filters, ${filterCount} active` : 'Filters'}
        onClick={() => setFilterPanelOpen(true)}
      >
        <FilterIcon size={22} />
        <span>Filters</span>
        {filterCount > 0 && <span className={styles.badge}>{filterCount}</span>}
      </button>
      <div className={styles.currentRow}>
        <span className={`${styles.currentCount} ${styles.currentHighlight}`}>{countLabel}</span>
        <div role="group" aria-label="Grid view" className={`${styles.currentHighlight} flex md:hidden`}>
          {([[1, '1 column', GridSingleIcon], [2, '2 columns', GridDoubleIcon]] as const).map(([cols, label, Icon]) => (
            <button
              key={cols}
              type="button"
              aria-label={label}
              aria-pressed={mobileCols === cols}
              className={`${btnClass(mobileCols === cols)} ${styles.currentIconBtn}`}
              onClick={() => setMobileCols(cols)}
            >
              <Icon size={22} />
            </button>
          ))}
        </div>
      </div>
    </div>
    </div>
  )
}

// ─── Card ─────────────────────────────────────────────────────────────────────

/** A product card that follows the toolbar: model shots in Model view, no hover swap images-only. */
export function PlpGridCard({ product: p, brand, controls, squareImage }: {
  product: ProductItem
  brand: BrandKey
  controls: Pick<PlpControls, 'view' | 'desktopDense'>
  squareImage?: boolean
}) {
  const { StarIcon } = BRAND_ICONS[brand]
  const showModel = controls.view === 'model' && !!p.hoverImage && p.hasModelImage !== false
  return (
    <ProductCard
      name={p.name}
      price={p.price ?? ''}
      originalPrice={p.originalPrice}
      defaultImage={showModel ? p.hoverImage! : p.image}
      // Images-only 5-column grid: no hover swap, just the gallery.
      hoverImage={controls.desktopDense ? undefined : showModel ? p.image : p.hoverImage}
      href={`/${brand}${p.href}`}
      quickAddProduct={toQuickAddProduct(p)}
      squareImage={squareImage}
      swatches={brand !== 'lal' ? DEFAULT_PRODUCT_SWATCHES : undefined}
      infoClassName={styles.cardInfo}
      quickAddClassName={styles.cardQuickAdd}
      {...tgrRatingProps(brand, p, StarIcon)}
    />
  )
}

/** "No pieces match" — shown under the grid when the filters leave nothing. */
export function PlpEmpty({ controls }: { controls: PlpControls }) {
  return (
    <div className={styles.empty}>
      <p className={styles.emptyText}>No pieces match those filters</p>
      <button type="button" className={styles.ctl} onClick={controls.clearAllMaterials}>
        Clear filters
      </button>
    </div>
  )
}
