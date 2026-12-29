'use client'

import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import QRCode from 'qrcode'
import * as oalIcons from '@/src/components/icons/oal'
import * as tgrIcons from '@/src/components/icons/tgr'
import * as lalIcons from '@/src/components/icons/lal'
import * as ibIcons from '@/src/components/icons/ib'
import * as mnnIcons from '@/src/components/icons/mnn'
import { getBrandFromPathname } from '../_config/brands'
import { ArControls, ArNotice, ArAfterChoice, ViewInRoomButton } from '../_components/ViewInRoom'
import type { ArChoice, ArPhone, ArProblem } from '../_components/ViewInRoom'
import { Button } from '../_components/Button'
import v2Styles from '../_components/ViewInRoom/ViewInRoomV2.module.css'
import { SIZE_W, SIZE_H, SWATCH, CHIP_GAP, ROW_GAP, BELOW_ART, LABEL_W, LABEL_H, LABEL_GAP, ROW_LABELS, sizeChipTexture, swatchTexture, rowLabelTexture } from '../_components/ViewInRoom/buildWallArtUsdz'
import { SIZE_OPTIONS, FRAME_COLORS, FRAME_TYPES, CENTER_COLORS, VinylPreviewSvg } from '../product/MusicMemoriesCustomizer'
import styles from './view-in-room-scenarios.module.css'

/**
 * View in Room: every case on one page, for review on a desktop browser. Each card
 * shows the phone screens of one case (iPhone and Android) drawn from the real parts
 * where they exist (the AR controls, the chips' own textures, the pop-ups), and how far
 * it's built: Live (try it on a phone), Next (designed here, being built), or a note.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BRAND_ICONS: Record<string, any> = { oal: oalIcons, tgr: tgrIcons, lal: lalIcons, ib: ibIcons, mnn: mnnIcons }

// Wall meters → screen pixels in the phone mock (the phone is 300px wide)
const PX_PER_M = 300
const IN = 0.0254
const px = (m: number) => m * PX_PER_M

// ── The two kinds of product ────────────────────────────────────────────────
const MM_SIZES: ArChoice[] = SIZE_OPTIONS.map((s) => ({ value: s.value, label: s.value.replace('x', '×') + '"' }))
const MM_MATERIALS: ArChoice[] = FRAME_TYPES.map((f) => ({ value: f.value, label: f.label }))
const MM_FRAMES: ArChoice[] = FRAME_COLORS.map((c) => ({ value: c.value, label: c.label, hex: c.hex }))
// All of Us Here (no live preview): the same sizes, its own four frame colors
const P5_FRAMES: ArChoice[] = [
  { value: 'black', label: 'Black', hex: 'var(--frame-color-black)' },
  { value: 'white', label: 'White', hex: 'var(--frame-color-white)' },
  { value: 'walnut', label: 'Walnut', hex: 'var(--frame-color-walnut)' },
  { value: 'gold', label: 'Gold', hex: 'var(--frame-color-gold)' },
]
const P5_ART = '/images/lal/view-in-room/all-of-us-here.jpg'

type Status = 'live' | 'next' | 'waiting' | 'apple'
const STATUS_LABEL: Record<Status, string> = {
  live: 'Live · try it',
  next: 'Next · designed here',
  waiting: 'Waiting on Vercel setup',
  apple: 'Apple’s screen',
}

interface Config {
  /** The product, as Apple's AR banner names it */
  name: string
  /** What AR lets the shopper change */
  materials?: ArChoice[] | null
  frames?: ArChoice[] | null
  /** The artwork image; none: the Music Memories record, drawn by its own preview */
  art: string | null
  /** The edge or frame color on the wall */
  edge: string
}
const MM_CANVAS: Config = { name: 'Music Memories Custom Canvas', materials: MM_MATERIALS, frames: MM_FRAMES, art: null, edge: FRAME_COLORS[1].hex }
const MM_METAL: Config = { name: 'Music Memories Custom Canvas', materials: MM_MATERIALS, frames: null, art: null, edge: FRAME_TYPES[1].edge }
const P5_COLORS: Config = { name: 'All of Us Here - Custom Portrait Canvas', materials: null, frames: P5_FRAMES, art: P5_ART, edge: 'var(--frame-color-walnut)' }
const P5_ONE: Config = { name: 'All of Us Here - Custom Portrait Canvas', materials: null, frames: null, art: P5_ART, edge: 'var(--frame-color-black)' }

export default function ViewInRoomScenariosPage() {
  const brand = getBrandFromPathname(usePathname())
  const icons = BRAND_ICONS[brand] ?? lalIcons
  const [phones, setPhones] = useState<'both' | ArPhone>('both')
  const textures = useChipTextures()
  const show = (p: ArPhone) => phones === 'both' || phones === p
  const base = `/${brand}/product`

  const iphoneAr = (c: Config, banner: Banner, extra?: ReactNode) => (
    <IphoneAr config={c} textures={textures} banner={banner} extra={extra} />
  )
  const androidAr = (c: Config, props: Partial<Parameters<typeof ArControls>[0]> = {}, overlay?: ReactNode) => (
    <AndroidAr config={c} controls={props} overlay={overlay} XIcon={icons.XIcon} />
  )
  const both = (iphone: ReactNode, android: ReactNode) => (
    <>
      {show('iphone') && <Phone label="iPhone">{iphone}</Phone>}
      {show('android') && <Phone label="Android">{android}</Phone>}
    </>
  )
  const notice = (problem: ArProblem, phone: ArPhone) => (
    <PageScreen>
      <div className={styles.modal}><ArNotice problem={problem} phone={phone} Icon={icons.WarningIcon} /></div>
    </PageScreen>
  )

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>View in Room · every case</h1>
        <p className={styles.note}>
          Each card is one case, with the iPhone and Android screens. <b>Live</b> works on the site now: scan the code
          with your phone. <b>Next</b> is designed here and is being built. The AR controls, chips and pop-ups are the real
          parts, so a change to them shows here after a reload.
        </p>
        <div className={styles.toggle} role="group" aria-label="Phones">
          {(['both', 'iphone', 'android'] as const).map((p) => (
            <button key={p} type="button" aria-pressed={p === phones} className={styles.chip} onClick={() => setPhones(p)}>
              {p === 'both' ? 'Both phones' : p === 'iphone' ? 'iPhone' : 'Android'}
            </button>
          ))}
        </div>
      </header>

      <Section title="1. What the shopper can change in AR" text="Live-preview products keep the material choice. Products without a live preview don’t: the material is fixed by the SKU, but its frame colors can still change.">
        <Card title="Live preview · Canvas" status="live" tryUrl={`${base}/1?vir=1&frame=canvas&color=black&size=18x24`}
          text="Music Memories. Material, size and frame color. Frame color shows because Canvas is picked.">
          {both(iphoneAr(MM_CANVAS, CHECKOUT_EDIT), androidAr(MM_CANVAS))}
        </Card>
        <Card title="Live preview · Metal or Acrylic" status="live" tryUrl={`${base}/1?vir=1&frame=metal&size=18x24`}
          text="Music Memories with Metal picked. Material and size; no frame color row (only Canvas has frame colors).">
          {both(iphoneAr(MM_METAL, CHECKOUT_EDIT), androidAr(MM_METAL))}
        </Card>
        <Card title="No live preview · frame colors" status="next" tryUrl={`${base}/5?vir=1&frame=walnut&size=M`}
          text="All of Us Here. Size and frame color, no material. Today it has size only; frame color is being added.">
          {both(iphoneAr(P5_COLORS, CHECKOUT_EDIT), androidAr(P5_COLORS))}
        </Card>
        <Card title="No live preview · one frame color" status="next"
          text="A SKU sold in one frame color: size only. The frame color row hides when there’s nothing to choose.">
          {both(iphoneAr(P5_ONE, CHECKOUT_EDIT), androidAr(P5_ONE))}
        </Card>
      </Section>

      <Section title="2. Opening AR" text="The View in Room button shows for every material, in the gallery and in the item editor, and only once AR can open.">
        <Card title="While AR gets ready" status="next"
          text="No button yet: the gallery’s button and the editor’s link appear once the 3D file is ready (a second or two), so a tap never hits “still loading.”">
          <Phone label="Loading"><PageScreen /></Phone>
          <Phone label="Ready"><PageScreen button={<ViewInRoomButton Icon={icons.ViewInRoomIcon} collapse={false} onClick={() => {}} className={styles.galleryButton} />} /></Phone>
        </Card>
        <Card title="Before you start" status="live" tryUrl={`${base}/1?vir=1`}
          text="The tip before AR, on both phones. OK opens AR (only a tap can start it).">
          <Phone label="Both phones"><PageScreen><div className={styles.modal}><Tip /></div></PageScreen></Phone>
        </Card>
        <Card title="On a computer" status="live" tryUrl={`${base}/1`}
          text="Desktop has no AR: the button shows a QR code that opens the same design on the phone. Scanning it opens the Before you start tip by itself.">
          <div className={styles.desktop}><QrMock /></div>
        </Card>
      </Section>

      <Section title="3. In AR" text="Add to cart where the design can be bought, and a photo of the view.">
        <Card title="Add to cart" status="next"
          text="iPhone: Apple’s banner button says Add to cart. Apple can’t tell us which chips were tapped, so when AR closes the shopper confirms the size and frame, and that adds it (see 4). Android: Add to cart under the controls, with the price for what’s on the wall.">
          {both(iphoneAr(MM_CANVAS, CHECKOUT_CART), androidAr(MM_CANVAS, { cart: { ready: true, priceLabel: '$120', onAdd: () => {}, onFinish: () => {} } }))}
        </Card>
        <Card title="Design not finished" status="next"
          text="A required field is still empty (the song, for example), so it can’t be bought yet. The button takes the shopper back to finish it.">
          {both(iphoneAr(MM_CANVAS, CHECKOUT_EDIT), androidAr(MM_CANVAS, { cart: { ready: false, priceLabel: '$120', onAdd: () => {}, onFinish: () => {} } }))}
        </Card>
        <Card title="Photo of the view" status="next"
          text="iPhone: Apple’s own shutter button (tap for a photo, hold for a video), already there. Android: a Take photo button; Chrome’s camera access is experimental, so it needs testing on a phone, with a screenshot hint if it doesn’t work.">
          {both(iphoneAr(MM_CANVAS, CHECKOUT_EDIT, <span className={styles.shutterHint}>Apple’s shutter</span>),
            androidAr(MM_CANVAS, { onPhoto: () => {}, PhotoIcon: icons.CameraIcon, cart: { ready: true, priceLabel: '$120', onAdd: () => {}, onFinish: () => {} } }))}
        </Card>
      </Section>

      <Section title="4. After AR closes" text="The shopper lands back on the product page, with the item editor showing what they chose in AR.">
        <Card title="iPhone · ask after closing" status="next"
          text="Apple’s AR viewer can’t tell the page which chips were tapped, so the page asks. It starts on the current choices and only shows the rows AR had.">
          {show('iphone') && <Phone label="iPhone"><PageScreen><div className={styles.sheet}><AfterChoiceMock /></div></PageScreen></Phone>}
        </Card>
        <Card title="iPhone · after Add to cart in AR" status="next"
          text="The same question, but the button adds the item, with the price for the picks. The cart opens after.">
          {show('iphone') && <Phone label="iPhone"><PageScreen><div className={styles.sheet}><AfterChoiceMock cart /></div></PageScreen></Phone>}
        </Card>
        <Card title="Android · already updated" status="next"
          text="The AR controls are part of the page, so the editor already shows the AR choices. A short note says what changed.">
          {show('android') && <Phone label="Android"><PageScreen toast="Updated to 24×32″ · Black" /></Phone>}
        </Card>
        <Card title="From the QR code · desktop updates" status="waiting"
          text="After AR on the phone, the desktop page shows the same choices. Needs a small store on Vercel to pass them between the two; skipped until it’s set up.">
          <div className={styles.desktop}><p className={styles.placeholder}>Desktop editor updates to the phone’s choices</p></div>
        </Card>
      </Section>

      <Section title="5. When AR can’t open" text="A clear message and what to do next, for every case the page can tell.">
        <Card title="Phone without AR" status="next" text="An older phone, or a tablet without AR.">
          <Phone label="Both phones">{notice('no-ar', 'iphone')}</Phone>
        </Card>
        <Card title="Inside an app’s browser" status="next" text="Instagram, Facebook, Gmail and others open links in their own browser, where AR doesn’t work.">
          {both(notice('in-app', 'iphone'), notice('in-app', 'android'))}
        </Card>
        <Card title="Camera not allowed" status="next" text="The shopper said no to the camera, or turned it off for the browser.">
          <Phone label="Both phones">{notice('camera', 'android')}</Phone>
        </Card>
        <Card title="Didn’t load" status="next" text="No connection, or the 3D viewer failed to load.">
          <Phone label="Both phones">{notice('load', 'iphone')}</Phone>
        </Card>
        <Card title="Android · no wall found" status="next" text="AR is on but hasn’t found a wall after about 15 seconds. Over the camera, so the shopper can keep trying.">
          {show('android') && <Phone label="Android">{androidAr(MM_CANVAS, {}, <div className={styles.cameraNotice}><ArNotice problem="no-wall" phone="android" /></div>)}</Phone>}
        </Card>
        <Card title="iPhone · Apple’s own error" status="apple"
          text="When Apple’s viewer can’t read the file it shows this, and the page isn’t told. We avoid it by checking every file we make (the black-frame bug was one).">
          {show('iphone') && <Phone label="iPhone"><AppleError /></Phone>}
        </Card>
      </Section>
    </main>
  )
}

// ── Layout ──────────────────────────────────────────────────────────────────
function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <p className={styles.note}>{text}</p>
      <div className={styles.cards}>{children}</div>
    </section>
  )
}

function Card({ title, text, status, tryUrl, children }: { title: string; text: string; status: Status; tryUrl?: string; children: ReactNode }) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <h3 className={styles.cardTitle}>{title}</h3>
        <span className={styles.status} data-status={status}>{STATUS_LABEL[status]}</span>
      </div>
      <p className={styles.cardText}>{text}</p>
      <div className={styles.screens}>{children}</div>
      {tryUrl && <TryIt path={tryUrl} />}
    </article>
  )
}

function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className={styles.phoneWrap}>
      <div className={styles.phone}>{children}</div>
      <figcaption className={styles.phoneLabel}>{label}</figcaption>
    </figure>
  )
}

/** Live cases: the link, and a QR code to open it on a phone */
function TryIt({ path }: { path: string }) {
  const [code, setCode] = useState<string | null>(null)
  const [url, setUrl] = useState(path)
  useEffect(() => {
    const full = `${window.location.origin}${path}`
    setUrl(full)
    QRCode.toDataURL(full, { margin: 1, width: 160 }).then(setCode).catch(() => setCode(null))
  }, [path])
  return (
    <div className={styles.tryIt}>
      {code && <img src={code} alt="QR code that opens this case on your phone" className={styles.tryQr} />}
      <a href={url} target="_blank" rel="noreferrer" className={styles.tryLink}>{url.replace(/^https?:\/\//, '')}</a>
    </div>
  )
}

// ── Screens ─────────────────────────────────────────────────────────────────
/** The product page behind a pop-up: the gallery image, the title, an option or two */
function PageScreen({ children, button, toast }: { children?: ReactNode; button?: ReactNode; toast?: string }) {
  return (
    <div className={styles.pageScreen}>
      <div className={styles.pageGallery}><img src={P5_ART} alt="" className={styles.pageImage} />{button}</div>
      <div className={styles.pageLines}>
        <span className={styles.pageLine} />
        <span className={`${styles.pageLine} ${styles.pageLineShort}`} />
        <span className={styles.pageField}>{toast ? 'L – 24″ × 32″' : ''}</span>
        <span className={styles.pageField}>{toast ? 'Canvas · Black' : ''}</span>
      </div>
      {toast && <div className={styles.toast} role="status">{toast}</div>}
      {children && <div className={styles.scrim}>{children}</div>}
    </div>
  )
}

function Tip() {
  return (
    <div className={v2Styles.tip}>
      <h2 className={v2Styles.tipTitle}>Before you start</h2>
      <ol className={v2Styles.tipSteps}>
        <li>Stand up and face the wall a few steps away</li>
        <li>Hold your phone upright and point it at the wall</li>
        <li>Move it slowly until your canvas appears</li>
      </ol>
      <div className={v2Styles.tipActions}>
        <Button variant="primary" className={v2Styles.tipOk}>OK</Button>
        <Button variant="link">Cancel</Button>
      </div>
    </div>
  )
}

function QrMock() {
  return (
    <div className={styles.qrMock}>
      <span className={styles.qrBox} aria-hidden="true" />
      <div>
        <p className={styles.cardTitle}>View in Room</p>
        <p className={styles.cardText}>See your canvas on your own wall, at its real size.</p>
        <ol className={styles.qrSteps}>
          <li>Scan the code with your phone camera</li>
          <li>Follow the steps on your phone</li>
          <li>Tap OK to see your canvas on your wall</li>
        </ol>
      </div>
    </div>
  )
}

// Music Memories' prices (canvas at each size; Metal and Acrylic add theirs)
const MM_PRICE: Record<string, number> = { '9x12': 50, '12x16': 75, '18x24': 120, '24x32': 145, '30x40': 190 }
const MM_PREMIUM: Record<string, number> = { canvas: 0, metal: 75, acrylic: 115 }

function AfterChoiceMock({ cart = false }: { cart?: boolean }) {
  const [material, setMaterial] = useState('canvas')
  const [size, setSize] = useState('24x32')
  const [frame, setFrame] = useState('black')
  return (
    <ArAfterChoice confirmLabel={cart ? 'Add to cart · $' + (MM_PRICE[size] + MM_PREMIUM[material]) : undefined} materials={MM_MATERIALS} material={material} onMaterial={setMaterial}
      sizes={MM_SIZES} size={size} onSize={setSize}
      frameColors={material === 'canvas' ? MM_FRAMES : null} frameColor={frame} onFrameColor={setFrame} />
  )
}

// Apple's AR banner: we choose the words (the title is the product's name), Apple draws it
interface Banner { subtitle: string; button: string }
const CHECKOUT_EDIT: Banner = { subtitle: 'Tap a size or frame under the art', button: 'Edit design' }
const CHECKOUT_CART: Banner = { subtitle: 'Tap a size or frame, then add it', button: 'Add to cart' }

type Textures = Record<string, string>

/** The iPhone chips: the same textures the AR file holds */
function useChipTextures(): Textures {
  const [textures, setTextures] = useState<Textures>({})
  useEffect(() => {
    const urls: string[] = []
    const make = async () => {
      const out: Textures = {}
      const add = async (key: string, data: Promise<Uint8Array>) => {
        const url = URL.createObjectURL(new Blob([await data as BlobPart], { type: 'image/png' }))
        urls.push(url)
        out[key] = url
      }
      await Promise.all((Object.keys(ROW_LABELS) as (keyof typeof ROW_LABELS)[]).map((k) => add(`Label${k}`, rowLabelTexture(ROW_LABELS[k]))))
      // The swatches need real colors: read the page's own frame color tokens
      const css = getComputedStyle(document.documentElement)
      const hexOf = (c: string) => c.startsWith('var(') ? css.getPropertyValue(c.slice(4, -1)).trim() : c
      for (const on of [false, true]) {
        await Promise.all([
          ...MM_MATERIALS.map((m) => add(`Mat:${m.value}_${on}`, sizeChipTexture(m.label, on))),
          ...MM_SIZES.map((s) => add(`Size:${s.value}_${on}`, sizeChipTexture(s.label, on))),
          ...[...MM_FRAMES, ...P5_FRAMES].map((c) => add(`Frame:${c.value}_${on}`, swatchTexture(hexOf(c.hex as string), on))),
        ])
      }
      setTextures(out)
    }
    make()
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])
  return textures
}

const MOCK_SIZE = { w: 18, h: 24 }

function WallArt({ config }: { config: Config }) {
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const style = { width: px(MOCK_SIZE.w * IN), height: px(MOCK_SIZE.h * IN), borderColor: config.edge }
  if (config.art) return <img src={config.art} alt="" className={styles.art} style={style} />
  return (
    <span className={`${styles.art} ${styles.artRecord}`} style={style}>
      <VinylPreviewSvg idSuffix={`mock${id}`} songTitle="Here Comes the Sun" memory="Our first dance" names="Dana & Sam · 06.14.2019" centerHex={CENTER_COLORS[0].hex} />
    </span>
  )
}

/** iPhone, in AR: Apple's screen, with our chips hung on the wall under the art */
function IphoneAr({ config, textures, banner, extra }: { config: Config; textures: Textures; banner: Banner; extra?: ReactNode }) {
  const row = (kind: 'Mat' | 'Size' | 'Frame', items: ArChoice[], current: string) => {
    const swatch = kind === 'Frame'
    const label = textures[`Label${kind}`]
    return (
      <div className={styles.wallGroup} style={{ gap: px(LABEL_GAP) }}>
        <div style={{ width: px(LABEL_W), height: px(LABEL_H) }}>{label && <img src={label} alt={ROW_LABELS[kind]} className={styles.fill} />}</div>
        <div className={styles.wallRow} style={{ gap: px(CHIP_GAP) }}>
          {items.map((it) => {
            const src = textures[`${kind}:${it.value}_${it.value === current}`]
            return <span key={it.value} style={{ width: px(swatch ? SWATCH : SIZE_W), height: px(swatch ? SWATCH : SIZE_H) }}>{src && <img src={src} alt="" className={styles.fill} />}</span>
          })}
        </div>
      </div>
    )
  }
  const frameNow = config.frames === P5_FRAMES ? 'walnut' : 'black'
  return (
    <div className={`${styles.screen} ${styles.wall}`}>
      <div className={styles.appleTop}>
        <span className={styles.appleRound}>✕</span>
        <span className={styles.applePill}><b>AR</b> Object</span>
        <span className={styles.appleRound}>⇪</span>
      </div>
      <div className={styles.wallStack} style={{ gap: px(ROW_GAP) }}>
        <div style={{ marginBottom: px(BELOW_ART - ROW_GAP) }}><WallArt config={config} /></div>
        {config.materials && row('Mat', config.materials, config.edge === FRAME_TYPES[1].edge ? 'metal' : 'canvas')}
        {row('Size', MM_SIZES, '18x24')}
        {config.frames && row('Frame', config.frames, frameNow)}
      </div>
      <div className={styles.appleBottom}>
        <span className={styles.shutter} aria-label="Apple’s shutter button" />
        {extra}
        <div className={styles.appleBanner}>
          <span className={styles.appleBannerText}>
            <span className={styles.appleBannerTitle}>{config.name}</span>
            <span className={styles.appleBannerSub}>{banner.subtitle}</span>
          </span>
          <span className={styles.appleBannerButton}>{banner.button}</span>
        </div>
      </div>
    </div>
  )
}

/** Android, in AR: the camera, with our real controls on top */
function AndroidAr({ config, controls, overlay, XIcon }: {
  config: Config
  controls: Partial<Parameters<typeof ArControls>[0]>
  overlay?: ReactNode
  XIcon?: React.ComponentType<{ size?: number }>
}) {
  const [material, setMaterial] = useState(config.edge === FRAME_TYPES[1].edge ? 'metal' : 'canvas')
  const [size, setSize] = useState('18x24')
  const [frame, setFrame] = useState(config.frames === P5_FRAMES ? 'walnut' : 'black')
  const frames = config.materials ? (material === 'canvas' ? config.frames : null) : config.frames
  return (
    <div className={`${styles.screen} ${styles.camera}`}>
      <span className={styles.androidClose}>{XIcon ? <XIcon size={20} /> : '✕'}</span>
      <div className={styles.cameraArt}><WallArt config={config} /></div>
      {overlay}
      <div className={`${v2Styles.viewer} ${styles.cameraControls}`} {...{ 'ar-status': 'session-started' }}>
        <ArControls
          materials={config.materials ? config.materials.map((m) => ({ value: m.value as 'canvas', label: m.label, edgeHex: '' })) : null}
          material={material} onMaterial={setMaterial}
          sizes={MM_SIZES} size={size} onSize={setSize}
          frameColors={frames && frames.length > 1 ? frames : null} frameColor={frame} onFrameColor={setFrame}
          {...controls}
        />
      </div>
    </div>
  )
}

/** What Apple shows when its viewer can't read a file (the page isn't told) */
function AppleError() {
  return (
    <div className={`${styles.screen} ${styles.appleError}`}>
      <div className={styles.appleTop}>
        <span className={styles.appleRound}>✕</span>
        <span className={styles.applePill}>AR <b>Object</b></span>
        <span className={styles.appleRound}>⇪</span>
      </div>
      <p className={styles.appleErrorText}>Object could not be opened.</p>
    </div>
  )
}
