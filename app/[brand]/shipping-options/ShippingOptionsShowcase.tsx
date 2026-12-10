'use client'

import { useState, type CSSProperties } from 'react'
import { BRANDS } from '../_config/brands'
import { Field } from '../_components/Field'
import {
  SHIPPING_FONTS,
  ShippingOptions,
  shippingFontStyle,
  type ShippingBadge,
  type ShippingFont,
  type ShippingMethod,
} from '../_components/ShippingOptions'
import styles from './ShippingOptionsShowcase.module.css'

const FREE: ShippingMethod = {
  id: 'free',
  name: 'Free Shipping',
  estimate: 'Get it by Tue, Dec 22 - Wed, Dec 23',
  price: 0,
}

const EXPRESS: ShippingMethod = {
  id: 'express',
  name: 'Express Shipping',
  estimate: 'Get it by Thu, Dec 17 - Fri, Dec 18',
  price: 14.95,
}

/**
 * The two designs for marking the Christmas option, with their default copy
 * for the badge and the green line (both editable on the page). The Light /
 * Dark toggle only changes the badge color, so each design shows both ways.
 * v1: the corner badge carries the whole message.
 * v2: a shorter badge, plus the green guarantee line under the date.
 * v3: no corner badge; the guarantee line itself is drawn as a badge-style
 *     tag (background, gift icon, text) in its row under the date.
 */
const DESIGNS: {
  key: 'v1' | 'v2' | 'v3'
  label: string
  caption: string
  badge: string
  line: string
}[] = [
  {
    key: 'v1',
    label: 'V1',
    caption: 'Badge only',
    badge: 'Guaranteed Delivery by Christmas',
    line: '',
  },
  {
    key: 'v2',
    label: 'V2',
    caption: 'Badge + line',
    badge: 'Arrives by Christmas',
    line: 'Guaranteed Delivery by Christmas',
  },
  {
    key: 'v3',
    label: 'V3',
    caption: 'Line only',
    badge: '',
    line: 'Guaranteed Delivery by Christmas',
  },
]

/**
 * V1 only: the wordings for its badge. Guaranteed is the default; Custom text
 * opens fields to write your own. V2 has its own Text toggle (V2_TEXTS).
 */
const V1_TEXTS: {
  key: 'guaranteed' | 'arrives' | 'custom'
  label: string
  badge: string
}[] = [
  {
    key: 'guaranteed',
    label: 'Guaranteed by Christmas',
    badge: 'Guaranteed Delivery by Christmas',
  },
  {
    key: 'arrives',
    label: 'Arrives by Christmas',
    badge: 'Arrives by Christmas',
  },
  { key: 'custom', label: 'Custom text', badge: '' },
]

type V1TextKey = (typeof V1_TEXTS)[number]['key']

/** V2: its own badge and line, or Custom text to write both */
const V2_TEXTS = [
  { key: 'default', label: 'Default' },
  { key: 'custom', label: 'Custom text' },
] as const

type V2TextKey = (typeof V2_TEXTS)[number]['key']

/** Light is the pale badge with green text, Dark the solid green badge with white text */
const BADGE_TONES: {
  key: 'light' | 'dark'
  label: string
  tone: ShippingBadge['tone']
}[] = [
  { key: 'light', label: 'Light', tone: 'subtle' },
  { key: 'dark', label: 'Dark', tone: 'solid' },
]

type ToneKey = (typeof BADGE_TONES)[number]['key']

/**
 * V3 only, in place of Light / Dark: the line as plain green text, or on a
 * background — always the light one
 */
const V3_STYLES: {
  key: 'text' | 'background'
  label: string
  tone: ShippingBadge['tone']
}[] = [
  { key: 'text', label: 'Text only', tone: 'plain' },
  { key: 'background', label: 'With background', tone: 'subtle' },
]

type V3StyleKey = (typeof V3_STYLES)[number]['key']

type Copy = { badge: string; line: string }

const V1 = DESIGNS.find((d) => d.key === 'v1')!

/** Custom text starts from the Guaranteed wording */
const DEFAULT_CUSTOM_COPY: Copy = { badge: V1_TEXTS[0].badge, line: V1.line }

const V2 = DESIGNS.find((d) => d.key === 'v2')!

/** V2's Custom text starts from its own badge and line */
const DEFAULT_CUSTOM_COPY_V2: Copy = { badge: V2.badge, line: V2.line }

type DesignKey = (typeof DESIGNS)[number]['key']

/**
 * The delivery-guarantee greens compared by the toggle. Dark green is each
 * theme's own `--colors-delivery-guarantee`; Green comes from globals.css
 * (`--delivery-guarantee-green-*`). `hex` is only the label printed under each
 * toggle — keep it in step with the CSS. Custom opens two color pickers.
 */
const GREEN_VERSIONS = [
  {
    key: 'dark',
    label: 'Dark green',
    hex: '#166534',
    color: 'var(--colors-delivery-guarantee)',
  },
  {
    key: 'green',
    label: 'Green',
    hex: '#008844',
    color: 'var(--delivery-guarantee-green-bright)',
  },
  { key: 'custom', label: 'Custom', hex: undefined, color: undefined },
] as const

type GreenKey = (typeof GREEN_VERSIONS)[number]['key']

/** The final combination, shown on its own in the Final view: V3, the line on its background, in Text 2 */
const RECOMMENDED = {
  design: 'v3',
  v1Text: 'arrives',
  v2Text: 'default',
  tone: 'light',
  v3Style: 'background',
  green: 'dark',
  fontSize: 'text2',
} as const

/**
 * Final: only the final combination, no controls — what the page opens on.
 * Options: the toggles, to explore every version.
 */
const VIEWS = [
  { key: 'recommended', label: 'Final' },
  { key: 'options', label: 'Options' },
] as const

type ViewKey = (typeof VIEWS)[number]['key']

/** The type scale for the badge (and V3's line tag); Text 2 is the default */
const FONT_SIZES = SHIPPING_FONTS.map((f) => ({ key: f.value, label: f.label }))

type FontSizeKey = ShippingFont

type CustomColors = { background: string; text: string }

/**
 * What the custom pickers start on: the light badge as the themes draw it
 * (the pale green and the dark green). These are only the pickers' starting
 * values — a color picker needs a hex, it cannot start from a CSS variable.
 */
const DEFAULT_CUSTOM_COLORS: CustomColors = {
  background: '#E7F3EB',
  text: '#166534',
}

/**
 * The shipping step at mobile size (375 × 690 at most), once per brand, side
 * by side — each frame carries its own data-theme, so all five themes show at
 * once. It opens on the final combination; Options brings up the
 * toggles that swap the design (v1 / v2 / v3), the wording (v1 only), the
 * badge (light / dark) and the color in every frame.
 */
export function ShippingOptionsShowcase() {
  const [view, setView] = useState<ViewKey>('recommended')
  const [design, setDesign] = useState<DesignKey>('v1')
  const [v1Text, setV1Text] = useState<V1TextKey>('guaranteed')
  const [v2Text, setV2Text] = useState<V2TextKey>('default')
  const [tone, setTone] = useState<ToneKey>('light')
  const [v3Style, setV3Style] = useState<V3StyleKey>('background')
  const [green, setGreen] = useState<GreenKey>('dark')
  const [fontSize, setFontSize] = useState<FontSizeKey>('text4')
  // Kept while switching around, so a custom wording or color is never lost
  const [customCopy, setCustomCopy] = useState(DEFAULT_CUSTOM_COPY)
  const [customCopyV2, setCustomCopyV2] = useState(DEFAULT_CUSTOM_COPY_V2)
  const [customColors, setCustomColors] = useState(DEFAULT_CUSTOM_COLORS)

  // What the frames show: the final combination, or the toggles' choice.
  // The toggles keep their own state, so Options picks up where it was left
  const recommended = view === 'recommended'
  const shown: {
    design: DesignKey
    v1Text: V1TextKey
    v2Text: V2TextKey
    tone: ToneKey
    v3Style: V3StyleKey
    green: GreenKey
    fontSize: FontSizeKey
  } = recommended ? RECOMMENDED : { design, v1Text, v2Text, tone, v3Style, green, fontSize }

  const customTextV1 = shown.design === 'v1' && shown.v1Text === 'custom'
  const customTextV2 = shown.design === 'v2' && shown.v2Text === 'custom'
  const customText = customTextV1 || customTextV2
  // The fields edit whichever design's custom copy is showing; each keeps its own
  const [editCopy, setEditCopy, defaultCopy] = customTextV2
    ? ([customCopyV2, setCustomCopyV2, DEFAULT_CUSTOM_COPY_V2] as const)
    : ([customCopy, setCustomCopy, DEFAULT_CUSTOM_COPY] as const)
  const customColor = shown.green === 'custom'

  const currentDesign = DESIGNS.find((d) => d.key === shown.design)!
  const text: Copy = customText
    ? editCopy
    : shown.design !== 'v1'
      ? { badge: currentDesign.badge, line: currentDesign.line }
      : {
          badge: V1_TEXTS.find((t) => t.key === shown.v1Text)!.badge,
          line: V1.line,
        }
  const badgeTone = BADGE_TONES.find((t) => t.key === shown.tone)!.tone
  const copyEdited = editCopy.badge !== defaultCopy.badge || editCopy.line !== defaultCopy.line
  const colorsEdited =
    customColors.background !== DEFAULT_CUSTOM_COLORS.background || customColors.text !== DEFAULT_CUSTOM_COLORS.text
  const setCopyField = (field: keyof Copy, value: string) => setEditCopy((c) => ({ ...c, [field]: value }))
  const setColor = (field: keyof CustomColors, value: string) => setCustomColors((c) => ({ ...c, [field]: value }))

  // Both methods arrive before Christmas, so both carry the badge and the line.
  // An empty field hides that piece: no badge, or no green line
  // V3 draws the line as a tag: plain text, or on the light badge background
  const christmas = {
    guarantee: text.line.trim() || undefined,
    guaranteeStyle:
      shown.design === 'v3'
        ? {
            tone: V3_STYLES.find((s) => s.key === shown.v3Style)!.tone,
            withGiftIcon: true,
          }
        : undefined,
    // V2: the gift icon moves from the badge to the green line
    guaranteeWithGiftIcon: shown.design === 'v2',
    badge: text.badge.trim() ? { text: text.badge, tone: badgeTone, withGiftIcon: shown.design !== 'v2' } : undefined,
  }
  const methods: ShippingMethod[] = [
    { ...FREE, ...christmas },
    { ...EXPRESS, ...christmas },
  ]

  // Set inside the themed frame, so it wins over the theme's own value. Dark
  // green sets nothing, so the theme's token shows through. Custom paints the
  // badge background and the text (the badge's and the line's) directly.
  // Text 2 is what the badge uses anyway, so it sets nothing
  const screenStyle = {
    ...(customColor
      ? {
          '--colors-delivery-guarantee': customColors.text,
          '--shipping-badge-background': customColors.background,
          '--shipping-badge-text': customColors.text,
        }
      : shown.green === 'green'
        ? { '--colors-delivery-guarantee': 'var(--delivery-guarantee-green-bright)' }
        : {}),
    // The badge's type, with padding to match (Text 2 sets nothing)
    ...shippingFontStyle(shown.fontSize),
  } as CSSProperties

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>Shipping Options</h1>
          <div className={styles.viewToggle} role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button
                key={v.key}
                type="button"
                aria-pressed={view === v.key}
                onClick={() => setView(v.key)}
                title={v.key === 'recommended' ? 'V3 · With background · Dark green · Text 2' : undefined}
                className={`${styles.viewOption} ${view === v.key ? styles.viewOptionOn : ''}`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {!recommended && (
          <div className={styles.toggles}>
            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="design-heading">
                Design
              </span>
              <div className={styles.versions} role="group" aria-labelledby="design-heading">
                {DESIGNS.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    aria-pressed={design === d.key}
                    onClick={() => setDesign(d.key)}
                    className={`${styles.version} ${design === d.key ? styles.versionOn : ''}`}
                  >
                    <span className={styles.versionLabel}>{d.label}</span>
                    <span className={styles.versionHex}>{d.caption}</span>
                  </button>
                ))}
              </div>
            </div>

            {design === 'v1' && (
              <div className={styles.toggleGroup}>
                <span className={styles.toggleHeading} id="text-heading">
                  Text
                </span>
                <div className={styles.versions} role="group" aria-labelledby="text-heading">
                  {V1_TEXTS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      aria-pressed={v1Text === t.key}
                      aria-controls={t.key === 'custom' ? 'custom-text' : undefined}
                      onClick={() => setV1Text(t.key)}
                      className={`${styles.version} ${v1Text === t.key ? styles.versionOn : ''}`}
                    >
                      <span className={styles.versionLabel}>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {design === 'v2' && (
              <div className={styles.toggleGroup}>
                <span className={styles.toggleHeading} id="text-v2-heading">
                  Text
                </span>
                <div className={styles.versions} role="group" aria-labelledby="text-v2-heading">
                  {V2_TEXTS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      aria-pressed={v2Text === t.key}
                      aria-controls={t.key === 'custom' ? 'custom-text' : undefined}
                      onClick={() => setV2Text(t.key)}
                      className={`${styles.version} ${v2Text === t.key ? styles.versionOn : ''}`}
                    >
                      <span className={styles.versionLabel}>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="badge-heading">
                Badge
              </span>
              <div className={styles.versions} role="group" aria-labelledby="badge-heading">
                {design === 'v3'
                  ? V3_STYLES.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        aria-pressed={v3Style === s.key}
                        onClick={() => setV3Style(s.key)}
                        className={`${styles.version} ${v3Style === s.key ? styles.versionOn : ''}`}
                      >
                        <span className={styles.versionLabel}>{s.label}</span>
                      </button>
                    ))
                  : BADGE_TONES.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        aria-pressed={tone === t.key}
                        onClick={() => setTone(t.key)}
                        className={`${styles.version} ${tone === t.key ? styles.versionOn : ''}`}
                      >
                        <span className={styles.versionLabel}>{t.label}</span>
                      </button>
                    ))}
              </div>
            </div>

            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="green-heading">
                Color
              </span>
              <div className={styles.versions} role="group" aria-labelledby="green-heading">
                {GREEN_VERSIONS.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    aria-pressed={green === v.key}
                    aria-controls={v.key === 'custom' ? 'custom-color' : undefined}
                    onClick={() => setGreen(v.key)}
                    className={`${styles.version} ${green === v.key ? styles.versionOn : ''}`}
                  >
                    <span className={styles.versionLabel}>{v.label}</span>
                    {v.hex && (
                      <span className={styles.versionHex} style={{ color: v.color }}>
                        {v.hex}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="font-heading">
                Font size
              </span>
              <div className={styles.versions} role="group" aria-labelledby="font-heading">
                {FONT_SIZES.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={fontSize === f.key}
                    onClick={() => setFontSize(f.key)}
                    className={`${styles.version} ${fontSize === f.key ? styles.versionOn : ''}`}
                  >
                    <span className={styles.versionLabel}>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* The fields for whichever Custom options are on, under the toggles */}
        {(customText || customColor) && (
          <div className={styles.customPanel}>
            {customText && (
              <div
                // New fields per design, so each floating label starts from that design's text
                key={shown.design}
                id="custom-text"
                className={styles.copyEditor}
                role="group"
                aria-label="Custom text"
              >
                <Field
                  variant="floating"
                  label="Badge"
                  value={editCopy.badge}
                  onChange={(e) => setCopyField('badge', e.target.value)}
                  hint="Empty hides the badge"
                  className={styles.copyField}
                />
                <Field
                  variant="floating"
                  label="Line below"
                  value={editCopy.line}
                  onChange={(e) => setCopyField('line', e.target.value)}
                  hint="Empty hides the green line"
                  className={styles.copyField}
                />
                {copyEdited && (
                  <button type="button" onClick={() => setEditCopy(defaultCopy)} className={styles.resetButton}>
                    Reset text
                  </button>
                )}
              </div>
            )}

            {customColor && (
              <div id="custom-color" className={styles.colorEditor} role="group" aria-label="Custom color">
                {(
                  [
                    ['background', 'Badge background'],
                    ['text', 'Text (badge and line)'],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className={styles.colorField}>
                    <input
                      type="color"
                      value={customColors[field]}
                      onChange={(e) => setColor(field, e.target.value)}
                      className={styles.colorSwatch}
                    />
                    <span className={styles.colorText}>
                      <span className={styles.colorLabel}>{label}</span>
                      <span className={styles.colorHex}>{customColors[field].toUpperCase()}</span>
                    </span>
                  </label>
                ))}
                {colorsEdited && (
                  <button
                    type="button"
                    onClick={() => setCustomColors(DEFAULT_CUSTOM_COLORS)}
                    className={styles.resetButton}
                  >
                    Reset colors
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      <ul className={styles.row}>
        {BRANDS.map((b) => (
          <li key={b.key} className={styles.item}>
            <div className={styles.meta}>
              <span className={styles.badge} title={b.label}>
                {b.shortLabel}
              </span>
            </div>
            <div className={styles.frameReset}>
              <div data-theme={b.key} className={styles.frame}>
                <div className={styles.screen} style={screenStyle}>
                  <ShippingOptions brand={b.key} methods={methods} defaultMethodId="express" />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
