'use client'

import { createElement, useCallback, useEffect, useRef, useState } from 'react'
import type { MutableRefObject, ReactNode } from 'react'
import { PanelPortal } from '../PanelPortal'
import { Modal } from '../Modal'
import { Button } from '../Button'
import type { WallArt } from './ViewInRoom'
import { ViewInRoomButton } from './ViewInRoom'
import { buildWallArtGlb } from './buildWallArtGlb'
import { buildWallArtUsdz } from './buildWallArtUsdz'
import type { UsdzEditor } from './buildWallArtUsdz'
import styles from './ViewInRoomV2.module.css'

type IconCmp = React.ComponentType<{ size?: number; color?: string; className?: string }>

// Google model-viewer, from Google's CDN (the build Lauren Marttila runs)
const MODEL_VIEWER_SRC = 'https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js'
let modelViewerLoading: Promise<void> | null = null
function loadModelViewer(): Promise<void> {
  if (typeof window === 'undefined' || customElements.get('model-viewer')) return Promise.resolve()
  if (!modelViewerLoading) {
    modelViewerLoading = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script')
      s.type = 'module'
      s.src = MODEL_VIEWER_SRC
      s.onload = () => customElements.whenDefined('model-viewer').then(() => resolve())
      s.onerror = () => { modelViewerLoading = null; reject(new Error('model-viewer failed to load')) }
      document.head.appendChild(s)
    })
  }
  return modelViewerLoading
}

interface XrHit { getPose: (space: unknown) => { transform: { matrix: Float32Array } } | null }
interface ArRendererLike {
  placeOnWall: boolean
  goalYaw: number
  threeRenderer: { xr: { getReferenceSpace: () => unknown } }
  getHitPoint: (hit: XrHit) => unknown
  wallPatched?: boolean
}

// How far a surface may lean and still count as a wall: the y of its normal (0 = upright, 0.25 ≈ 15°)
const WALL_MAX_NORMAL_Y = 0.25

/**
 * Android (WebXR): keep the art flat on the wall while it's dragged.
 * model-viewer 4.0.0 turns the art to face every surface the finger passes
 * over — the floor or a bed too — before it checks that it's a wall, so a drag
 * across a bed leaves the art at an angle to the wall; and it takes anything up
 * to ~40° off upright for a wall. Here only a true wall may move or turn it.
 */
function keepArtFlatOnWall(el: HTMLElement) {
  // model-viewer keeps its renderer behind a private symbol, on the element's prototype chain
  let ar: ArRendererLike | undefined
  for (let o: object | null = el; o && !ar; o = Object.getPrototypeOf(o)) {
    const key = Object.getOwnPropertySymbols(o).find((k) => k.description === 'renderer')
    if (key) ar = (el as unknown as Record<symbol, { arRenderer?: ArRendererLike }>)[key]?.arRenderer
  }
  if (!ar || ar.wallPatched || typeof ar.getHitPoint !== 'function') return
  const original = ar.getHitPoint
  ar.getHitPoint = function (this: ArRendererLike, hit: XrHit) {
    if (!this.placeOnWall) return original.call(this, hit)
    const yaw = this.goalYaw
    const pose = hit.getPose(this.threeRenderer.xr.getReferenceSpace())
    const upright = !!pose && Math.abs(pose.transform.matrix[5]) < WALL_MAX_NORMAL_Y
    const point = upright ? original.call(this, hit) : null
    // Not a wall: the art keeps the angle of the wall it's on
    if (point == null) this.goalYaw = yaw
    return point
  }
  ar.wallPatched = true
}

interface ModelViewerEl extends HTMLElement {
  activateAR: () => Promise<void>
  canActivateAR: boolean
}

/** `none`: a frame color that is No Frame (struck through; hex is the canvas's sides) */
export interface ArChoice { value: string; label: string; hex?: string; none?: boolean }

interface ViewInRoomV2Props {
  open: boolean
  onClose: () => void
  art: WallArt
  icons: { ArrowIcon?: IconCmp; ViewInRoomIcon?: IconCmp }
  fromQr?: boolean
  productName: string
  priceLabel: string
  /** In AR (Android, WebXR): the sizes we sell, and the frame colors (canvas only) */
  sizes: ArChoice[]
  size: string
  onSize: (v: string) => void
  frameColors?: ArChoice[] | null
  frameColor?: string
  onFrameColor?: (v: string) => void
  /** In AR, both phones: the materials (Canvas, Metal, Acrylic). The frame colors show for Canvas only */
  materials?: { value: WallArt['material']; label: string; edgeHex: string }[] | null
  material?: string
  onMaterial?: (v: string) => void
  /** In AR, both phones (Final V2): the record's center colors, each with the artwork in that color */
  centerColors?: (ArChoice & { src: string | null })[] | null
  centerColor?: string
  onCenterColor?: (v: string) => void
  /** iPhone: the "Edit size & design" button on Apple's AR banner was tapped */
  onQuickLookTap?: () => void
  sheetHeader?: ReactNode
  children?: ReactNode
  sheetKey?: string
  /**
   * 'direct': no screen of its own. While `open`, the model is loaded and built
   * out of sight, and `startRef.current()` opens the phone's AR straight from the
   * caller's tap (AR may only start from a tap, so the model is ready ahead).
   */
  mode?: 'screen' | 'direct'
  startRef?: MutableRefObject<(() => void) | null>
}

/**
 * Android (WebXR): the size, material and frame controls over the camera while AR is on.
 * Shown by the viewer's ar-status; the AR mockup (/[brand]/view-in-room-ar-mock) shows it too.
 */
export function ArControls({ materials, material, onMaterial, sizes, size, onSize, frameColors, frameColor, onFrameColor, centerColors, centerColor, onCenterColor, cart, onPhoto, PhotoIcon }: {
  materials?: ViewInRoomV2Props['materials']
  material?: string
  onMaterial?: (v: string) => void
  sizes: ArChoice[]
  size: string
  onSize: (v: string) => void
  /** Only when they show (Canvas) */
  frameColors?: ArChoice[] | null
  frameColor?: string
  onFrameColor?: (v: string) => void
  /** Final V2 only */
  centerColors?: ArChoice[] | null
  centerColor?: string
  onCenterColor?: (v: string) => void
  /**
   * Add to bag from AR. `ready`: the design can be bought as it is ("Add to bag · price");
   * otherwise the button takes the shopper back to finish it
   */
  cart?: { ready: boolean; priceLabel: string; onAdd: () => void; onFinish: () => void } | null
  /** A photo of the AR view */
  onPhoto?: (() => void) | null
  PhotoIcon?: IconCmp
}) {
  return (
    <div className={styles.arControls}>
      {materials && materials.length > 1 && onMaterial && (
        <div className={styles.arRow}>
          <span className={styles.arLabel}>Material</span>
          <div className={styles.arChips}>
            {materials.map((m) => (
              <button key={m.value} type="button" aria-pressed={m.value === material}
                className={`${styles.arChip} ${m.value === material ? styles.arChipOn : ''}`} onClick={() => onMaterial(m.value)}>{m.label}</button>
            ))}
          </div>
        </div>
      )}
      <div className={styles.arRow}>
        <span className={styles.arLabel}>Size</span>
        <div className={styles.arChips}>
          {sizes.map((s) => (
            <button key={s.value} type="button" className={`${styles.arChip} ${s.value === size ? styles.arChipOn : ''}`} onClick={() => onSize(s.value)}>{s.label}</button>
          ))}
        </div>
      </div>
      {frameColors && onFrameColor && (
        <div className={styles.arRow}>
          <span className={styles.arLabel}>Frame Color</span>
          <div className={styles.arChips}>
            {frameColors.map((c) => (
              <button key={c.value} type="button" aria-label={c.label} aria-pressed={c.value === frameColor}
                className={`${styles.arSwatch} ${c.none ? styles.arSwatchNone : ''} ${c.value === frameColor ? styles.arSwatchOn : ''}`}
                style={{ ['--swatch' as string]: c.hex }} onClick={() => onFrameColor(c.value)} />
            ))}
          </div>
        </div>
      )}
      {centerColors && onCenterColor && (
        <div className={styles.arRow}>
          <span className={styles.arLabel}>Center Color</span>
          <div className={styles.arChips}>
            {centerColors.map((c) => (
              <button key={c.value} type="button" aria-label={c.label} aria-pressed={c.value === centerColor}
                className={`${styles.arSwatch} ${c.value === centerColor ? styles.arSwatchOn : ''}`}
                style={{ ['--swatch' as string]: c.hex }} onClick={() => onCenterColor(c.value)} />
            ))}
          </div>
        </div>
      )}
      {(cart || onPhoto) && (
        <div className={styles.arActions}>
          {onPhoto && (
            <button type="button" className={styles.arPhoto} aria-label="Take a photo" onClick={onPhoto}>
              {PhotoIcon && <PhotoIcon size={22} />}
            </button>
          )}
          {cart && (cart.ready
            ? <Button variant="primary" className={styles.arCart} onClick={cart.onAdd}>Add to bag · {cart.priceLabel}</Button>
            : <Button variant="secondary" className={styles.arCart} onClick={cart.onFinish}>Finish your design</Button>)}
        </div>
      )}
    </div>
  )
}

type ArStatus = 'not-presenting' | 'session-started' | 'object-placed' | 'failed'

/**
 * View in Room V2 — Google model-viewer, the phone's own AR:
 * Android → WebXR in Chrome (ARCore), our controls on top of the camera;
 * iPhone → Apple AR Quick Look (ARKit), Apple's own screen, opened by us with
 * our own USDZ anchored to a wall (model-viewer's own file isn't).
 * The art is a flat 3D model built in the browser at its real size; on the
 * page it faces the shopper and doesn't turn (no 3D rotation, no free resize).
 */
/** AR Quick Look: Safari says so; the other iPhone browsers (WKWebView) don't, but open it all the same (model-viewer's own test) */
function isQuickLookDevice(): boolean {
  // Testing on a computer: `?qlforce=1` builds the iPhone file as if on an iPhone
  if (new URLSearchParams(window.location.search).get('qlforce') === '1') return true
  const ua = navigator.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!ios) return false
  if (document.createElement('a').relList?.supports?.('ar')) return true
  return /CriOS\/|EdgiOS\/|FxiOS\/|GSA\/|DuckDuckGo\//.test(ua)
}

export function ViewInRoomV2({
  open, onClose, art, icons, fromQr, productName,
  sizes, size, onSize, frameColors, frameColor, onFrameColor, materials, material, onMaterial, centerColors, centerColor, onCenterColor, onQuickLookTap,
  sheetHeader, children, sheetKey, mode = 'screen', startRef,
}: ViewInRoomV2Props) {
  const direct = mode === 'direct'
  const { ArrowIcon, ViewInRoomIcon } = icons
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [src, setSrc] = useState<string | null>(null)
  const [building, setBuilding] = useState(false)
  const [mvEl, setMvEl] = useState<ModelViewerEl | null>(null)
  const [canAr, setCanAr] = useState<boolean | null>(null)
  const [arStatus, setArStatus] = useState<ArStatus>('not-presenting')
  const scrollRef = useRef<HTMLDivElement>(null)
  // iPhone: Safari opens rel="ar" links in AR Quick Look
  const [quickLook, setQuickLook] = useState(false)
  const [usdzUrl, setUsdzUrl] = useState<string | null>(null)
  const [editHint, setEditHint] = useState(false)
  const qlAnchor = useRef<HTMLAnchorElement | null>(null)
  const onQuickLookTapRef = useRef(onQuickLookTap)
  onQuickLookTapRef.current = onQuickLookTap

  useEffect(() => { setQuickLook(isQuickLookDevice()) }, [])

  // Load model-viewer the first time View in Room opens
  useEffect(() => {
    if (!open) return
    loadModelViewer().then(() => setReady(true)).catch(() => setLoadError(true))
  }, [open])

  // Lock the page behind (direct: there's no screen, the caller's page stays as it is)
  useEffect(() => {
    if (!open || direct) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  // (Re)build the model whenever the art changes: artwork, size, frame
  useEffect(() => {
    if (!open) return
    let cancelled = false
    setBuilding(true)
    const t = setTimeout(() => {
      buildWallArtGlb(art)
        .then((glb) => {
          if (cancelled) return
          const url = URL.createObjectURL(new Blob([glb as BlobPart], { type: 'model/gltf-binary' }))
          setSrc((prev) => { if (prev) setTimeout(() => URL.revokeObjectURL(prev.split('#')[0]), 4000); return url })
        })
        .catch(() => { /* keep the last model */ })
        .finally(() => { if (!cancelled) setBuilding(false) })
    }, 150)
    return () => { cancelled = true; clearTimeout(t) }
  }, [open, art.src, art.widthIn, art.heightIn, art.material, art.edgeHex, art.frameless]) // eslint-disable-line react-hooks/exhaustive-deps

  // iPhone: the in-AR editor — every size we sell, and the frame colors, as tappable chips under the art
  const qlEditor: UsdzEditor = {
    sizes: sizes.map((s) => {
      const [w, h] = s.value.split('x').map(Number)
      return { label: s.label, widthIn: w, heightIn: h }
    }),
    sizeIndex: Math.max(0, sizes.findIndex((s) => s.value === size)),
    frames: frameColors?.length ? frameColors.map((c) => ({ label: c.label, hex: c.hex ?? art.edgeHex, none: c.none })) : null,
    frameIndex: Math.max(0, frameColors?.findIndex((c) => c.value === frameColor) ?? 0),
    materials: materials?.length ? materials.map((m) => ({ label: m.label, material: m.value, edgeHex: m.edgeHex })) : null,
    materialIndex: Math.max(0, materials?.findIndex((m) => m.value === material) ?? 0),
    // Final V2: the art in every center color (once each artwork is ready)
    centers: centerColors?.length && centerColors.every((c) => c.src)
      ? centerColors.map((c) => ({ label: c.label, hex: c.hex ?? '', src: c.src as string }))
      : null,
    centerIndex: Math.max(0, centerColors?.findIndex((c) => c.value === centerColor) ?? 0),
  }
  const qlEditorKey = `${sizes.map((s) => s.value).join()}|${frameColors?.map((c) => c.value).join() ?? ''}|${materials?.map((m) => m.value).join() ?? ''}|${centerColors?.map((c) => c.value).join() ?? ''}`
  // The frame colors are Canvas's
  const showFrameColors = !!frameColors?.length && (!materials?.length || material === 'canvas')

  // iPhone: the wall-anchored USDZ, built ahead so the tap opens AR straight away
  useEffect(() => {
    if (!open || !quickLook) return
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    // Quick Look hangs wall content with its +Y out of the wall (tested on iPhone); ?qlface=z for the old way
    const facing = params.get('qlface') === 'z' ? 'z' : 'y'
    const t = setTimeout(() => {
      const t0 = performance.now()
      buildWallArtUsdz(art, facing, params.get('qleditor') === '0' ? null : qlEditor)
        .then((usdz) => {
          console.info(`[View in Room] iPhone file: ${(usdz.byteLength / 1e6).toFixed(1)} MB in ${Math.round(performance.now() - t0)} ms`)
          if (cancelled) return
          const url = URL.createObjectURL(new Blob([usdz as BlobPart], { type: 'model/vnd.usdz+zip' }))
          setUsdzUrl((prev) => { if (prev) setTimeout(() => URL.revokeObjectURL(prev), 4000); return url })
        })
        .catch((e) => { console.warn('[View in Room] iPhone file failed', e) /* keep the last model */ })
    }, 150)
    return () => { cancelled = true; clearTimeout(t) }
  }, [open, quickLook, art.src, art.widthIn, art.heightIn, art.material, art.edgeHex, art.frameless, qlEditorKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // The hidden rel="ar" link Quick Look opens from. It stays in the page while
  // AR is up, because Apple's banner button sends its tap back through it.
  useEffect(() => {
    if (!quickLook) return
    const a = document.createElement('a')
    a.rel = 'ar'
    a.style.display = 'none'
    a.appendChild(document.createElement('img'))
    a.addEventListener('message', (e) => {
      if ((e as MessageEvent).data === '_apple_ar_quicklook_button_tapped') onQuickLookTapRef.current?.()
    })
    document.body.appendChild(a)
    qlAnchor.current = a
    return () => { a.remove(); qlAnchor.current = null }
  }, [quickLook])

  // model-viewer's events: AR available here?, AR status, the iPhone banner button
  useEffect(() => {
    if (!mvEl) return
    keepArtFlatOnWall(mvEl)
    const onLoad = () => setCanAr(!!mvEl.canActivateAR)
    const onStatus = (e: Event) => setArStatus((e as CustomEvent<{ status: ArStatus }>).detail.status)
    const onQl = () => onQuickLookTap?.()
    mvEl.addEventListener('load', onLoad)
    mvEl.addEventListener('ar-status', onStatus)
    mvEl.addEventListener('quick-look-button-tapped', onQl)
    return () => {
      mvEl.removeEventListener('load', onLoad)
      mvEl.removeEventListener('ar-status', onStatus)
      mvEl.removeEventListener('quick-look-button-tapped', onQl)
    }
  }, [mvEl, onQuickLookTap])

  useEffect(() => { if (!open) { setArStatus('not-presenting'); setCanAr(null); setEditHint(false) } }, [open])
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }) }, [sheetKey])

  // iPhone: Apple's AR banner — the product and a button back to the editor. It can't follow the
  // chips tapped in AR, so it points at them instead of naming a size and price.
  // Pinch-resize off (only the sizes we sell).
  const banner = new URLSearchParams({
    callToAction: 'Edit design',
    checkoutTitle: productName,
    checkoutSubtitle: 'Tap a size or frame under the art',
    allowsContentScaling: '0',
  }).toString().replace(/\+/g, '%20')

  // Direct: a short note over the caller's page when AR can't open (yet)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const startAr = useCallback(() => {
    const a = qlAnchor.current
    if (quickLook && a && usdzUrl) {
      a.href = `${usdzUrl}#${banner}`
      a.click()
      // Back from AR: point the shopper at the editor and the way back in
      if (!direct) setEditHint(true)
      return
    }
    if (direct) {
      // iPhone: only our wall file has the size and frame chips — never model-viewer's
      // own Quick Look (plain, not on the wall) while ours is still being built
      if (quickLook) { setToast('Getting your canvas ready… Tap again in a moment.'); return }
      if (canAr === false) { setToast('AR isn’t available on this device. Open this page on your phone.'); return }
      if (!mvEl || canAr === null) { setToast('Getting your canvas ready… Tap again in a moment.'); return }
    }
    mvEl?.activateAR()
  }, [mvEl, quickLook, usdzUrl, banner, direct, canAr])
  // Direct: a tip first (stand facing the wall), and OK opens AR — still from the shopper's tap
  const [tipOpen, setTipOpen] = useState(false)
  useEffect(() => { if (!open) setTipOpen(false) }, [open])
  // Design preview (/[brand]/view-in-room-preview): `?virtip=1` shows the tip straight away
  useEffect(() => {
    if (direct && open && new URLSearchParams(window.location.search).get('virtip') === '1') setTipOpen(true)
  }, [direct, open])
  // Opened from the desktop QR code: the tip comes up by itself, once AR can start, so its
  // OK (still the shopper's own tap) opens AR at once. Once only — Cancel leaves it closed.
  const qrTipShown = useRef(false)
  const arReady = quickLook ? !!usdzUrl : canAr !== null
  useEffect(() => {
    if (!direct || !open || !fromQr || !arReady || qrTipShown.current) return
    qrTipShown.current = true
    setTipOpen(true)
  }, [direct, open, fromQr, arReady])
  useEffect(() => { if (startRef) startRef.current = open ? (direct ? () => setTipOpen(true) : startAr) : null })

  if (!open) return null

  const modelSrc = src ?? undefined

  const inAr = arStatus === 'session-started' || arStatus === 'object-placed'

  const viewer = ready && modelSrc ? createElement('model-viewer', {
    ref: (el: ModelViewerEl | null) => setMvEl(el),
    className: styles.viewer,
    src: modelSrc,
    alt: `${productName} on your wall`,
    ar: true,
    'ar-modes': 'webxr scene-viewer quick-look',
    'ar-placement': 'wall',
    // Only the sizes we sell: no pinch to 120%
    'ar-scale': 'fixed',
    // No 3D rotation on the page: no camera-controls, the art faces the shopper
    'camera-orbit': '0deg 90deg auto',
    'interaction-prompt': 'none',
    'shadow-intensity': '0.8',
    exposure: '1',
    'environment-image': 'neutral',
    // Direct: it's out of sight, so load it now rather than when it scrolls into view
    ...(direct ? { loading: 'eager' } : {}),
  },
    // Our own button below starts AR, so model-viewer's corner button is hidden
    <span slot="ar-button" className={styles.hiddenSlot} />,
    // Android (WebXR): the controls on top of the camera, while AR is on
    <ArControls key="ar-controls" materials={materials} material={material} onMaterial={onMaterial}
      sizes={sizes} size={size} onSize={onSize}
      frameColors={showFrameColors ? frameColors : null} frameColor={frameColor} onFrameColor={onFrameColor}
      centerColors={centerColors} centerColor={centerColor} onCenterColor={onCenterColor} />,
  ) : null

  // Direct: the viewer out of sight (AR takes the whole screen once it starts), and the note.
  // Inside the [data-theme] wrapper (PanelPortal), or the AR controls lose the brand's colors and type.
  if (direct) {
    return (
      <PanelPortal>
        <div className={styles.directHost} aria-hidden={!inAr}>{viewer}</div>
        {toast && <div className={styles.toast} role="status">{toast}</div>}
        <Modal open={tipOpen} onClose={() => setTipOpen(false)} labelledBy="vir-tip-title" closeIcon={null} dismissible={false} centered className={styles.tipPanel} overlayClassName={styles.tipOverlay}>
          <div className={styles.tip}>
            <h2 id="vir-tip-title" className={styles.tipTitle}>Before you start</h2>
            <ol className={styles.tipSteps}>
              <li>Stand up and face the wall a few steps away</li>
              <li>Hold your phone upright and point it at the wall</li>
              <li>Move it slowly until your canvas appears</li>
            </ol>
            <div className={styles.tipActions}>
              <Button variant="primary" className={styles.tipOk} onClick={() => { setTipOpen(false); startAr() }}>OK</Button>
              <Button variant="link" onClick={() => setTipOpen(false)}>Cancel</Button>
            </div>
          </div>
        </Modal>
      </PanelPortal>
    )
  }

  return (
    <PanelPortal>
      <div className={styles.root} role="dialog" aria-modal="true" aria-label="View in Room">
        <div className={styles.topBar}>
          <button type="button" className={styles.back} onClick={onClose}>
            {ArrowIcon && <ArrowIcon size={20} className={styles.backIcon} />}
            Back
          </button>
          <span className={styles.badge}>Final · model-viewer</span>
        </div>

        {fromQr && <p className={styles.note}>Opened from your computer. Your song, size and frame came with you.</p>}

        <div className={styles.stage}>
          {viewer}
          {(!ready || !modelSrc) && !loadError && <div className={styles.loading}>Preparing your canvas…</div>}
          {loadError && <div className={styles.loading}>Couldn&apos;t load the 3D viewer. Check your connection and try again.</div>}
          {/* The product page's View in Room button, in the same place: the preview's bottom-right corner */}
          <ViewInRoomButton Icon={ViewInRoomIcon} collapse={false} onClick={startAr}
            label={editHint ? 'View on your wall again' : 'View on your wall'}
            disabled={quickLook ? !usdzUrl || building : (!mvEl || canAr === false || inAr)} />
        </div>

        {(editHint || canAr === false || arStatus === 'failed') && (
          <div className={styles.ctaWrap}>
            {editHint && <p className={styles.small}>Change the size, frame or design below, then view it on your wall again.</p>}
            {canAr === false && <p className={styles.small}>AR isn&apos;t available on this device. Open this page on your phone.</p>}
            {arStatus === 'failed' && <p className={styles.small}>AR couldn&apos;t start. Point at a wall with some detail and try again.</p>}
          </div>
        )}

        {/* The customizer: change the song, size and frame before (iPhone) or during (Android) AR */}
        <div className={styles.sheet}>
          <div className={styles.sheetHeader}>{sheetHeader}</div>
          <div ref={scrollRef} className={styles.sheetScroll}>{children}</div>
        </div>
      </div>
    </PanelPortal>
  )
}
