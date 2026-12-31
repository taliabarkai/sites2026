'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { DEFAULT_NAV_LINKS, DEFAULT_TOPLINE, type NavLink } from '../../_config/siteContent'
import { Button } from '../Button'
import * as oalIcons from '@/src/components/icons/oal'
import * as mnnIcons from '@/src/components/icons/mnn'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons from '@/src/components/icons/ib'
import { SiteLogo } from '../SiteLogo'
import { ThemeSwitcher } from '../ThemeSwitcher'
import { MenuCategoryCarousel } from '../MenuCategoryCarousel'
import { CartSizeToggle } from './CartSizeToggle'
import { TrackOrderStateToggle } from './TrackOrderStateToggle'
import { NestedDrawerCountToggle } from './NestedDrawerCountToggle'
import { NestedDescriptionToggle } from './NestedDescriptionToggle'
import { GalleryLayoutToggle } from './GalleryLayoutToggle'
import { PersonalizeToggle } from './PersonalizeToggle'
import { NestedItemToggle } from './NestedItemToggle'
import { MaterialDisplayToggle } from './MaterialDisplayToggle'
import { StepsLayoutToggle } from './StepsLayoutToggle'
import { ToplineToggle } from './ToplineToggle'
import { GallerySwitchToggle } from './GallerySwitchToggle'
import { DesktopGalleryToggle } from './DesktopGalleryToggle'
import { FullscreenVersionToggle } from './FullscreenVersionToggle'
import { flowProductFor, livePreviewProductFor, renderedTemplateFor } from '../../product/_templates'
import { isFinalFlow, isPocFlow, personalizationFlowOf } from '../../_config/personalizationFlows'
import { isNestedDrawerProduct, isFreePreviewProduct, readToplineMode, TOPLINE_PROMO } from '../../_config/demoParams'
import { CartNoteToggle } from './CartNoteToggle'
import { CartOptionsToggle } from './CartOptionsToggle'
import { readShippingBar } from '../ShippingOptions'
import { UspStripToggle } from './UspStripToggle'
import { ArVersionToggle } from './ArVersionToggle'
import { MUSIC_MEMORIES_PRODUCT_IDS, SHOW_AR_VERSION_TOGGLE } from '../../_config/viewInRoomDemo'
import { isStickyPreviewProduct } from '../../_config/lalPdpTemplates'
import { FlowControls } from '../FloatingCart/FlowControls'
import { Topline, type ToplineProps } from '../Topline'
import { getBrandFromPathname, getBrandHomePath, resolveBrand, type BrandKey } from '../../_config/brands'
import { useCart } from '../../_context/CartContext'
import styles from './Header.module.css'
import { useHeaderScroll } from './useHeaderScroll'
import { useRevealOnScrollUp } from './useRevealOnScrollUp'

const BRAND_ICONS = {
  oal: oalIcons,
  mnn: mnnIcons,
  tgr: tgrIcons,
  lal: lalIcons,
  ib: ibIcons,
} as const

export type HeaderVariant = 'white' | 'transparent'

/**
 * A nav link rendered as artwork. Both states sit in the DOM stacked on top of
 * each other and crossfade, rather than swapping `src` on hover — that would
 * flash the first time, while the browser fetched the second image. Neither is
 * lazy-loaded; the nav is above the fold on every page.
 */
function NavLinkImage({ image, label }: { image: NonNullable<NavLink['image']>; label: string }) {
  return (
    <span className={styles.navImage}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.default} alt={label} className={styles.navImageDefault} />
      {/* Decorative: same link, same words — the alt above already names it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.hover} alt="" aria-hidden="true" className={styles.navImageHover} />
    </span>
  )
}

/**
 * Brands that fall back to the plain text label instead of a nav link's
 * artwork. OAL is out for now, pending its own version of the artwork.
 */
const NAV_IMAGE_EXCLUDED: readonly string[] = ['oal']

export interface HeaderProps {
  variant?: HeaderVariant
  brand?: BrandKey
  navLinks?: NavLink[]
  topline?: ToplineProps
  sticky?: boolean
  /**
   * Category pages: the header scrolls away with the page, then slides back in
   * from the top whenever the user scrolls up. Overrides `sticky`.
   */
  revealOnScrollUp?: boolean
  /**
   * Track My Order only: whether the default/error demo toggle belongs on
   * screen. The error it previews is a failed lookup, so it has nothing to
   * say once an order is found — the page passes false there.
   */
  showStateToggle?: boolean
}

/** The sticky-preview template's header: how far up the shopper scrolls, in screens, before it slides back in */
const LATE_REVEAL_SCREENS = 1.5
/** …and scroll steps smaller than this (px) are ignored */
const LATE_REVEAL_JITTER = 6

export function Header({
  variant = 'white',
  brand,
  navLinks = DEFAULT_NAV_LINKS,
  topline = DEFAULT_TOPLINE,
  sticky = true,
  revealOnScrollUp = false,
  showStateToggle = true,
}: HeaderProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const brandSegment = resolveBrand(brand ?? getBrandFromPathname(pathname))
  const logoHref = getBrandHomePath(brandSegment)

  const { items, openCart, closeCart } = useCart()
  const isScrolled = useHeaderScroll()
  const isCheckout = pathname.includes('/checkout')
  // The two pages the phases actually change. The presenter needs to see which
  // phase is running from the page itself, not only from inside the floating
  // cart they may have closed several steps ago.
  const isCartPage = pathname.endsWith('/cart')
  const isTrackOrder = pathname.endsWith('/track-order')
  const showNavImages = !NAV_IMAGE_EXCLUDED.includes(brandSegment)
  const [menuOpen, setMenuOpen] = useState(false)
  // Which dropdown is expanded in the mobile drawer (by label).
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const isSolid = variant === 'white' || isScrolled

  const icons = BRAND_ICONS[brandSegment]
  const { HamburgerIcon, XIcon, MagnifyingGlassIcon, PersonIcon, ShoppingBagIcon, PlusMinusIcon } = icons

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  // Esc closes the menu drawer.
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const headerRef = useRef<HTMLElement>(null)
  const toplineRef = useRef<HTMLDivElement>(null)

  // Only the bar sticks — the topline scrolls away. The header sticks
  // at `top: -<topline height>` (Header.module.css), so publish that height;
  // it varies with the topline's content, hence measured rather than a token.
  useEffect(() => {
    const header = headerRef.current
    const topline = toplineRef.current
    if (!header || !topline) return
    const sync = () => header.style.setProperty('--header-topline-height', `${topline.offsetHeight}px`)
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(topline)
    return () => observer.disconnect()
  }, [])
  // Keep the header in view while its menu or drawer is open.
  const headerHidden = useRevealOnScrollUp(revealOnScrollUp, headerRef, menuOpen)

  /* ── Checkout mode: logo only, horizontally centered ── */
  // Custom Personalization (mobile): the header scrolls away with the page —
  // the product's gallery is what sticks there, right at the top. Not OAL: its
  // header stays sticky and the live preview docks over it (PreviewDock)
  const flowPage = personalizationFlowOf(pathname)
  const scrollsAwayOnMobile = brandSegment !== 'oal' && flowPage?.flow === 'custom'
  // The final flows (V1–V3): not sticky at any width, on any theme — on mobile
  // the sticky gallery or the preview dock takes the top
  // LAL's sticky-preview template (/lal/product/3): the same — the topline is what sticks, not the header
  const stickyPreviewMatch = /\/product\/(\d+)\/?$/.exec(pathname)
  const isStickyPreviewPdp = !!stickyPreviewMatch && isStickyPreviewProduct(brandSegment, Number(stickyPreviewMatch[1]))
  const scrollsAway = isFinalFlow(flowPage?.flow) || isStickyPreviewPdp
  // …and their promo bar under the header: the promo message in the theme's
  // promo colors, shown or hidden (the header's Topline toggle)
  // (the sticky-preview template: sticky unless switched)
  const toplineMode = scrollsAway ? readToplineMode(searchParams, isStickyPreviewPdp ? 'sticky' : 'show') : 'hide'
  const promoBarShown = toplineMode !== 'hide'
  // Sticky: the header sticks parked above the screen so only the promo bar
  // stays in view; the page's sticky gallery (it lands under the header's
  // bottom edge) sits just below it. The bar's height is published for the
  // desktop's sticky column and V3's dock.
  const promoSticky = toplineMode === 'sticky'
  const promoRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const header = headerRef.current
    const promo = promoRef.current
    const root = document.documentElement
    // (the sticky-preview template publishes these itself, below)
    if (!promoSticky || isStickyPreviewPdp || !header || !promo) return
    const sync = () => {
      header.style.setProperty('--header-promo-offset', `${header.offsetHeight - promo.offsetHeight}px`)
      root.style.setProperty('--promo-sticky-height', `${promo.offsetHeight}px`)
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(header)
    observer.observe(promo)
    return () => {
      observer.disconnect()
      header.style.removeProperty('--header-promo-offset')
      root.style.removeProperty('--promo-sticky-height')
    }
  }, [promoSticky, isStickyPreviewPdp])
  // The sticky-preview template: the header scrolls away, and slides back in
  // only once the shopper has kept scrolling up for a while — not on the first
  // upward nudge. Any scroll down sends it away again.
  const [lateShown, setLateShown] = useState(false)
  useEffect(() => {
    if (!isStickyPreviewPdp) return
    let lastY = window.scrollY
    let up = 0
    const onScroll = () => {
      const y = window.scrollY
      const d = y - lastY
      if (Math.abs(d) < LATE_REVEAL_JITTER) return
      lastY = y
      if (d > 0) { up = 0; setLateShown(false); return }
      up -= d
      if (up >= window.innerHeight * LATE_REVEAL_SCREENS) setLateShown(true)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isStickyPreviewPdp])
  // …parked above the screen by all of it but the sticky topline; what shows is
  // published for the page's sticky gallery and columns
  useEffect(() => {
    const header = headerRef.current
    const root = document.documentElement
    if (!isStickyPreviewPdp || !header) return
    const sync = () => {
      const promoHeight = promoSticky ? promoRef.current?.offsetHeight ?? 0 : 0
      header.style.setProperty('--header-hidden-offset', `${header.offsetHeight - promoHeight}px`)
      root.style.setProperty('--promo-sticky-height', `${lateShown ? header.offsetHeight - (toplineRef.current?.offsetHeight ?? 0) : promoHeight}px`)
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(header)
    return () => {
      observer.disconnect()
      header.style.removeProperty('--header-hidden-offset')
      root.style.removeProperty('--promo-sticky-height')
    }
  }, [isStickyPreviewPdp, promoSticky, lateShown])
  const wrapperClass = `${revealOnScrollUp
    ? `${styles.wrapperReveal} ${headerHidden ? styles.wrapperHidden : ''}`
    : sticky ? styles.wrapper : styles.wrapperStatic} ${scrollsAwayOnMobile ? styles.wrapperScrollsOnMobile : ''} ${isStickyPreviewPdp ? `${styles.wrapperRevealLate} ${lateShown ? styles.wrapperRevealLateShown : ''}` : `${scrollsAway && !promoSticky ? styles.wrapperScrolls : ''} ${promoSticky ? styles.wrapperPromoSticky : ''}`}`

  /* Demo-only controls, on the two pages a phase actually changes. Rendered in
     both slots and switched by media query: the bar has room for them on
     desktop, and on mobile it does not — there they get a strip of their own
     directly under the bar, still at the top of the page. Only one slot is ever
     displayed, so the duplicate never reaches the accessibility tree. */
  const showTrackOrderToggle = isTrackOrder && showStateToggle
  const productIdMatch = pathname.match(/\/product\/(\d+)$/)
  const isNestedDrawerDemo = !!productIdMatch && isNestedDrawerProduct(brandSegment, Number(productIdMatch[1]))
  // Template PDPs (live preview) get a desktop gallery layout switch — on a
  // product's own URL and on the one-URL demo, /[brand]/product/livepreview
  // The personalization flows (/[brand]/product/simple-personalization,
  // /custom-personalization[/id]): one version each, so no version or gallery switch
  const isFinalPreview = flowPage?.flow === 'custom' || flowPage?.flow === 'v3'
  const pdpProductId = productIdMatch
    ? Number(productIdMatch[1])
    : flowPage
      ? (flowPage.productId ?? flowProductFor(flowPage.flow, brandSegment))
      : pathname.endsWith('/product/livepreview') ? livePreviewProductFor(brandSegment) : undefined
  const pdpTemplate = pdpProductId !== undefined ? renderedTemplateFor(brandSegment, pdpProductId) : undefined
  // The free-preview bag note's V1/V2 — on its product's page, and on the bag
  // page while a line in the bag carries a note
  const isFreePreviewPdp = !!productIdMatch && isFreePreviewProduct(brandSegment, Number(productIdMatch[1]))
  // Music Memories: which View in Room the page's button opens, V1 or V2
  const isViewInRoomPdp = brandSegment === 'lal' && !!productIdMatch && MUSIC_MEMORIES_PRODUCT_IDS.has(Number(productIdMatch[1]))
  // The floating cart carries its own Cart note toggle; the header keeps one only on the bag page
  const showCartNoteToggle = isCartPage && items.some(it => it.cartNote)
  const demoControls = isCheckout || isCartPage || showTrackOrderToggle || isNestedDrawerDemo || pdpTemplate || showCartNoteToggle || isFreePreviewPdp || isViewInRoomPdp || flowPage || isStickyPreviewPdp ? (
    <>
      {/* V2 (mobile), first: how the shopper switches between their personalization and the photos */}
      {flowPage?.flow === 'v2' && <GallerySwitchToggle className={`${styles.cartSizeToggle} ${styles.mobileOnlyControl}`} />}
      {/* Final-Poc and V3 (desktop, jewelry): the gallery two across, or the first image in focus */}
      {(isPocFlow(flowPage?.flow) || flowPage?.flow === 'v3') && brandSegment !== 'lal' && <DesktopGalleryToggle className={`${styles.cartSizeToggle} ${styles.desktopOnlyControl}`} />}
      {/* Phase 2: which full screen the expand arrows open */}
      {flowPage?.flow === 'phase2' && <FullscreenVersionToggle className={styles.cartSizeToggle} />}
      {/* The phases only reach the cart and checkout. Track My Order and the
          nested items Drawer product each get only their own controls. */}
      {(isCheckout || isCartPage) && <FlowControls brand={brandSegment} />}
      {isCheckout && <CartSizeToggle className={styles.cartSizeToggle} />}
      {showTrackOrderToggle && <TrackOrderStateToggle className={styles.cartSizeToggle} />}
      {isNestedDrawerDemo && <NestedDescriptionToggle className={styles.cartSizeToggle} />}
      {isNestedDrawerDemo && <NestedDrawerCountToggle className={styles.cartSizeToggle} />}
      {pdpTemplate && !flowPage && <GalleryLayoutToggle templateDefault={pdpTemplate.gallery.desktop} className={`${styles.cartSizeToggle} ${styles.desktopOnlyControl}`} />}
      {pdpTemplate && !flowPage && <PersonalizeToggle templateDefault={pdpTemplate.flow.defaultPlacement} className={styles.cartSizeToggle} />}
      {pdpTemplate && <NestedItemToggle defaultOn={isFinalPreview} className={styles.cartSizeToggle} />}
      {pdpTemplate && <MaterialDisplayToggle className={styles.cartSizeToggle} />}
      {/* The final flows on LAL: Music Memories' options in tabs or one form */}
      {brandSegment === 'lal' && isFinalFlow(flowPage?.flow) && <StepsLayoutToggle className={styles.cartSizeToggle} />}
      {isFinalFlow(flowPage?.flow) && <ToplineToggle className={styles.cartSizeToggle} />}
      {isStickyPreviewPdp && <ToplineToggle defaultMode="sticky" className={styles.cartSizeToggle} />}
      {isFreePreviewPdp && <UspStripToggle className={styles.cartSizeToggle} />}
      {isViewInRoomPdp && SHOW_AR_VERSION_TOGGLE && <ArVersionToggle className={styles.cartSizeToggle} />}
      {showCartNoteToggle && <CartNoteToggle className={styles.cartSizeToggle} />}
      {/* The bag page's own settings — checkout button, Order Total and
          reminder, messaging — together in one dropdown */}
      {isCartPage && <CartOptionsToggle className={styles.cartSizeToggle} />}
    </>
  ) : null
  const demoBar = demoControls && <div className={styles.demoBar}>{demoControls}</div>

  if (isCheckout) {
    return (
      <header className={wrapperClass}>
        <div className={`${styles.shell} ${styles.solid}`}>
          <div className={styles.checkoutBarInner}>
            <Link href={logoHref} className={styles.checkoutLogo} aria-label="Home" onClick={() => closeCart()}>
              <SiteLogo brand={brandSegment} priority />
            </Link>
            {/* Brand switcher — checkout keeps the logo-only bar, this sits to its right.
                The cart-size control is demo-only and lives on checkout alone. */}
            <div className={styles.checkoutSwitcher}>
              <div className={styles.demoInline}>{demoControls}</div>
              <ThemeSwitcher brand={brandSegment} />
            </div>
          </div>
        </div>
        {demoBar}
      </header>
    )
  }

  // The bag page's Christmas shipping bar sticks with the header bar under it;
  // its height is published so the bag's sticky summary column clears it
  const christmasBarRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const bar = christmasBarRef.current
    const root = document.documentElement
    if (!isCartPage || !bar) return
    const sync = () => root.style.setProperty('--header-christmas-bar-height', `${bar.offsetHeight}px`)
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(bar)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--header-christmas-bar-height')
    }
  }, [isCartPage])
  /* ── Default & transparent modes ── */
  const shellClass = [
    styles.shell,
    isSolid ? styles.solid : styles.transparent,
  ].join(' ')

  return (
    <header ref={headerRef} className={wrapperClass}>
      <div className={shellClass}>
        <div ref={toplineRef} className={styles.toplineWrap}>
          <Topline {...topline} />
          {/* Mobile: the demo chips ride on the announcement bar and scroll away with it */}
          {demoControls && <div className={styles.demoOverTopline}>{demoControls}</div>}
        </div>
        <div className={styles.bar}>
          <div className={styles.barInner}>
            {/* Menu + Search: icon-only on mobile, labelled on desktop. The
                menu opens the same drawer at every width; the inline desktop
                nav moved into it so the bar stays logo-centred. */}
            <div className={styles.barLeft}>
              <button
                type="button"
                className={styles.labeledButton}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                aria-controls="site-menu-drawer"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className={styles.buttonIcon} aria-hidden="true">
                  {menuOpen ? <XIcon /> : <HamburgerIcon />}
                </span>
                <span className={styles.buttonLabel}>Menu</span>
              </button>
              <button type="button" className={styles.labeledButton} aria-label="Search">
                <span className={styles.buttonIcon} aria-hidden="true">
                  <MagnifyingGlassIcon />
                </span>
                <span className={styles.buttonLabel}>Search</span>
              </button>
            </div>

            <Link href={logoHref} className={styles.logo} aria-label="Home">
              <SiteLogo brand={brandSegment} priority />
            </Link>

            <div className={styles.actions}>
              <div className={styles.demoInline}>{demoControls}</div>
              <ThemeSwitcher brand={brandSegment} />
              {/* Hidden on mobile for now (accountButton) — may come back */}
              <button type="button" className={`${styles.iconButton} ${styles.accountButton}`} aria-label="Account">
                <PersonIcon />
              </button>
              <button
                type="button"
                className={styles.cartButton}
                aria-label={`Cart${items.length > 0 ? ` (${items.length})` : ''}`}
                onClick={() => openCart()}
              >
                <ShoppingBagIcon />
                {items.length > 0 && (
                  <span className={styles.cartCount}>{items.length}</span>
                )}
              </button>
            </div>
          </div>
        </div>
        {/* The final flows: the promo bar under the header bar, in the theme's promo colors */}
        {/* (LAL's sticky-preview PDP: the sale bar — a title over the offer and its code) */}
        {promoBarShown && (
          <div ref={promoRef}>
            {isStickyPreviewPdp
              ? <Topline variant="sale" saleTitle="End of Year Sale" saleOffer="Extra 30% off" saleCode="NEW30" />
              : <Topline promoCenter={TOPLINE_PROMO} variant="promo" />}
          </div>
        )}
        {/* The bag page: the Christmas shipping promise, in the delivery-guarantee green */}
        {isCartPage && (
          <div
            ref={christmasBarRef}
            className={`${styles.christmasBar} ${readShippingBar(searchParams) === 'light' ? styles.christmasBarLight : ''}`}
          >
            <p>Select Urgent Shipping for Guaranteed Delivery By Christmas</p>
          </div>
        )}
      </div>

      {/* Always in the DOM: the CSS transform drives show/hide so the panel
          animates both ways (CLAUDE.md, Panel / Drawer Animation). `inert`
          keeps the closed drawer out of the tab order and accessibility tree. */}
      <button
        type="button"
        className={`${styles.overlay} ${menuOpen ? styles.overlayVisible : ''}`}
        aria-label="Close menu"
        tabIndex={menuOpen ? 0 : -1}
        aria-hidden={!menuOpen}
        onClick={() => setMenuOpen(false)}
      />
      <nav
        id="site-menu-drawer"
        className={`${styles.drawer} ${menuOpen ? styles.drawerOpen : ''}`}
        aria-label="Menu"
        inert={!menuOpen}
      >
        <div className={styles.drawerHeader}>
          <Link href={logoHref} className={styles.drawerLogo} aria-label="Home" onClick={() => setMenuOpen(false)}>
            <SiteLogo brand={brandSegment} />
          </Link>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <XIcon />
          </button>
        </div>
        <ul className={styles.drawerList}>
          {navLinks.map((link) => (
            <li key={link.href}>
              {link.groups ? (
                <>
                  <button
                    type="button"
                    className={`${styles.drawerLink} ${styles.drawerTrigger}`}
                    aria-expanded={openDropdown === link.label}
                    onClick={() =>
                      setOpenDropdown((cur) => (cur === link.label ? null : link.label))
                    }
                  >
                    {link.label}
                    <span
                      className={`${styles.drawerToggleIcon} ${openDropdown === link.label ? styles.drawerToggleIconOpen : ''}`}
                      aria-hidden="true"
                    >
                      <PlusMinusIcon size={24} />
                    </span>
                  </button>
                  {openDropdown === link.label && (
                    <div className={styles.drawerGroups}>
                      {link.groups.map((group) => (
                        <div key={group.title}>
                          <p className={styles.drawerGroupTitle}>{group.title}</p>
                          <ul className={styles.drawerSubList}>
                            {group.links.map((child) => (
                              <li key={child.href}>
                                <Link
                                  href={child.href}
                                  className={styles.drawerSubLink}
                                  onClick={() => setMenuOpen(false)}
                                >
                                  {child.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : link.children ? (
                <>
                  <button
                    type="button"
                    className={`${styles.drawerLink} ${styles.drawerTrigger}`}
                    aria-expanded={openDropdown === link.label}
                    onClick={() =>
                      setOpenDropdown((cur) => (cur === link.label ? null : link.label))
                    }
                  >
                    {link.label}
                    <span
                      className={`${styles.drawerToggleIcon} ${openDropdown === link.label ? styles.drawerToggleIconOpen : ''}`}
                      aria-hidden="true"
                    >
                      <PlusMinusIcon size={24} />
                    </span>
                  </button>
                  {openDropdown === link.label && (
                    <ul className={styles.drawerSubList}>
                      {link.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            className={styles.drawerSubLink}
                            onClick={() => setMenuOpen(false)}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : link.highlight ? (
                <Button
                  href={link.href}
                  variant="primary"
                  className={styles.drawerCta}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Button>
              ) : (
                <Link
                  href={link.href}
                  className={`${styles.drawerLink} ${link.image && showNavImages ? styles.navLinkImage : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.image && showNavImages
                    ? <NavLinkImage image={link.image} label={link.label} />
                    : link.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <MenuCategoryCarousel
          brand={brandSegment}
          className={styles.drawerCarousel}
          onNavigate={() => setMenuOpen(false)}
        />
      </nav>
    </header>
  )
}
