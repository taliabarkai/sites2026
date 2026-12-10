'use client'

import { useState, type CSSProperties } from 'react'
import { BRANDS } from '../_config/brands'
import { Field } from '../_components/Field'
import {
  SHIPPING_FONTS,
  ShippingOptions,
  shippingFontStyle,
  shippingLineFontStyle,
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

/** V2: the green line as text only (with the gift icon), or on the light background as a tag */
const V2_LINES = [
  { key: 'text', label: 'Text only' },
  { key: 'background', label: 'With background' },
] as const

type V2LineKey = (typeof V2_LINES)[number]['key']

/** Which methods carry the Christmas guarantee (badge and line): both, or only Express */
const METHOD_SCOPES = [
  { key: 'all', label: 'All methods' },
  { key: 'express', label: 'Express only' },
] as const

type MethodScopeKey = (typeof METHOD_SCOPES)[number]['key']

/**
 * Light is the pale badge with green text, Dark the solid green badge with
 * white text, Custom opens pickers for the badge's own text and background
 */
const BADGE_TONES: {
  key: 'light' | 'dark' | 'custom'
  label: string
  tone: ShippingBadge['tone']
}[] = [
  { key: 'light', label: 'Light', tone: 'subtle' },
  { key: 'dark', label: 'Dark', tone: 'solid' },
  { key: 'custom', label: 'Custom', tone: 'subtle' },
]

type ToneKey = (typeof BADGE_TONES)[number]['key']

/**
 * V3 only, in place of Light / Dark: the line as plain green text, or on a
 * background (its text color at 10%). V3 has no corner badge, so no Custom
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
  v2Line: 'text',
  tone: 'light',
  v3Style: 'background',
  green: 'dark',
  fontSize: 'text2',
  methodScope: 'all',
} as const

/** Final's Content defaults: with the badge on, the line reads "Arrives by Christmas" */
const FINAL_COPY = {
  line: 'Guaranteed Delivery by Christmas',
  lineWithBadge: 'Arrives by Christmas',
  badge: 'Guaranteed',
}

/** Final, Show badge: a black badge (the theme's text color behind inverse text) in Text 4 */
const FINAL_BADGE_STYLE = {
  '--shipping-badge-background': 'var(--colors-text)',
  '--shipping-badge-text': 'var(--colors-text-inverse)',
  // The badge in Text 4, with the tighter padding to match
  ...shippingFontStyle('text4'),
} as CSSProperties

/**
 * Final: the line text's size (the badge stays Text 4). Picking one also
 * sets the icon to go with it: 20px for Text 2, 16px for Text 4
 */
const FINAL_LINE_FONTS = [
  { key: 'text2', label: 'Text 2', iconSize: '20' },
  { key: 'text4', label: 'Text 4', iconSize: '16' },
] as const

type FinalLineFontKey = (typeof FINAL_LINE_FONTS)[number]['key']

/** Final: the line's starting color, the same in every brand */
// Lowercase, as a color input gives its value back
const FINAL_LINE_COLOR = '#00702b'

/** Final: the gift icon's size. 20px has no spacing token of its own: 8px + 12px */
const FINAL_ICON_SIZES = [
  { key: '16', label: '16px', size: 'var(--spacing-sm)' },
  { key: '20', label: '20px', size: 'calc(var(--spacing-xxs) + var(--spacing-xs))' },
  { key: '24', label: '24px', size: 'var(--spacing-md)' },
] as const

type FinalIconSizeKey = (typeof FINAL_ICON_SIZES)[number]['key']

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
 * The shipping step once per brand: full width on mobile, and on desktop
 * at its real width (520px, 690 tall at most), side by side — each frame
 * carries its own data-theme, so all five themes show at
 * once. It opens on the final combination; Options brings up the
 * toggles that swap the design (v1 / v2 / v3), the wording (v1 only), the
 * badge (light / dark) and the color in every frame.
 */
export function ShippingOptionsShowcase() {
  const [view, setView] = useState<ViewKey>('recommended')
  const [design, setDesign] = useState<DesignKey>('v1')
  const [v1Text, setV1Text] = useState<V1TextKey>('guaranteed')
  const [v2Text, setV2Text] = useState<V2TextKey>('default')
  const [v2Line, setV2Line] = useState<V2LineKey>('text')
  const [tone, setTone] = useState<ToneKey>('light')
  const [v3Style, setV3Style] = useState<V3StyleKey>('background')
  const [green, setGreen] = useState<GreenKey>('dark')
  const [fontSize, setFontSize] = useState<FontSizeKey>('text4')
  const [finalLineFont, setFinalLineFont] = useState<FinalLineFontKey>('text2')
  // Final: the line's own size, apart from the badge
  const [finalIconSize, setFinalIconSize] = useState<FinalIconSizeKey>('20')
  // Final: the line's text color (its 10% background follows), in both rows
  const [finalLineColor, setFinalLineColor] = useState(FINAL_LINE_COLOR)
  // Final: Show badge, and the Content fields. Null until typed in, so the
  // line follows the badge (Guaranteed Delivery / Arrives by Christmas)
  const [finalShowBadge, setFinalShowBadge] = useState(false)
  const [finalLineText, setFinalLineText] = useState<string | null>(null)
  const [finalBadgeText, setFinalBadgeText] = useState<string | null>(null)
  const finalLine = finalLineText ?? (finalShowBadge ? FINAL_COPY.lineWithBadge : FINAL_COPY.line)
  const finalBadge = finalBadgeText ?? FINAL_COPY.badge
  const finalCopyEdited = finalLineText !== null || finalBadgeText !== null
  const finalLineStyle = {
    ...shippingLineFontStyle(finalLineFont),
    '--shipping-icon-size': FINAL_ICON_SIZES.find((s) => s.key === finalIconSize)!.size,
    '--colors-delivery-guarantee': finalLineColor,
  } as CSSProperties
  const [methodScope, setMethodScope] = useState<MethodScopeKey>('all')
  // Kept while switching around, so a custom wording or color is never lost
  const [customCopy, setCustomCopy] = useState(DEFAULT_CUSTOM_COPY)
  const [customCopyV2, setCustomCopyV2] = useState(DEFAULT_CUSTOM_COPY_V2)
  const [customColors, setCustomColors] = useState(DEFAULT_CUSTOM_COLORS)
  // The badge's own colors (Badge: Custom), apart from the Color toggle's
  const [badgeColors, setBadgeColors] = useState(DEFAULT_CUSTOM_COLORS)

  // What the frames show: the final combination, or the toggles' choice.
  // The toggles keep their own state, so Options picks up where it was left
  const recommended = view === 'recommended'
  const shown: {
    design: DesignKey
    v1Text: V1TextKey
    v2Text: V2TextKey
    v2Line: V2LineKey
    tone: ToneKey
    v3Style: V3StyleKey
    green: GreenKey
    fontSize: FontSizeKey
    methodScope: MethodScopeKey
  } = recommended ? RECOMMENDED : { design, v1Text, v2Text, v2Line, tone, v3Style, green, fontSize, methodScope }

  const customTextV1 = shown.design === 'v1' && shown.v1Text === 'custom'
  const customTextV2 = shown.design === 'v2' && shown.v2Text === 'custom'
  const customText = customTextV1 || customTextV2
  // The fields edit whichever design's custom copy is showing; each keeps its own
  const [editCopy, setEditCopy, defaultCopy] = customTextV2
    ? ([customCopyV2, setCustomCopyV2, DEFAULT_CUSTOM_COPY_V2] as const)
    : ([customCopy, setCustomCopy, DEFAULT_CUSTOM_COPY] as const)
  const customColor = shown.green === 'custom'
  // The corner badge's own colors; V3 has no corner badge
  const customBadge = shown.design !== 'v3' && shown.tone === 'custom'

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
  const badgeColorsEdited =
    badgeColors.background !== DEFAULT_CUSTOM_COLORS.background || badgeColors.text !== DEFAULT_CUSTOM_COLORS.text
  const setBadgeColor = (field: keyof CustomColors, value: string) => setBadgeColors((c) => ({ ...c, [field]: value }))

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
        : shown.design === 'v2' && shown.v2Line === 'background'
          ? { tone: 'subtle' as const, withGiftIcon: true }
          : undefined,
    // V2: the gift icon moves from the badge to the green line
    guaranteeWithGiftIcon: shown.design === 'v2',
    badge: text.badge.trim() ? { text: text.badge, tone: badgeTone, withGiftIcon: shown.design !== 'v2' } : undefined,
  }
  // Final: the line as a tag, and the badge when Show badge is on. An empty
  // field hides that piece
  const finalChristmas: Partial<ShippingMethod> = {
    guarantee: finalLine.trim() || undefined,
    guaranteeStyle: { tone: 'subtle', withGiftIcon: true },
    badge: finalShowBadge && finalBadge.trim() ? { text: finalBadge, tone: 'solid' } : undefined,
  }
  const methods: ShippingMethod[] = recommended
    ? [
        { ...FREE, ...finalChristmas },
        { ...EXPRESS, ...finalChristmas },
      ]
    : [
        // Express only: Free Shipping shows no guarantee, neither badge nor line
        shown.methodScope === 'all' ? { ...FREE, ...christmas } : FREE,
        { ...EXPRESS, ...christmas },
      ]

  // Set inside the themed frame, so it wins over the theme's own value. Dark
  // green sets nothing, so the theme's token shows through. Custom paints the
  // badge background and the text (the badge's and the line's) directly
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
    // Badge: Custom paints only the corner badge, never the line; it wins over Color's
    ...(customBadge
      ? { '--shipping-badge-background': badgeColors.background, '--shipping-badge-text': badgeColors.text }
      : {}),
    // The badge's type, with padding to match
    ...shippingFontStyle(shown.fontSize),
    ...(recommended ? { ...(finalShowBadge ? FINAL_BADGE_STYLE : {}), ...finalLineStyle } : {}),
  } as CSSProperties

  // One frame per brand, in a row
  const renderRow = (rowMethods: ShippingMethod[], rowStyle: CSSProperties) => (
    <ul className={styles.row} aria-label="Shipping options by brand">
      {BRANDS.map((b) => (
        <li key={b.key} className={styles.item}>
          <div className={styles.meta}>
            <span className={styles.badge} title={b.label}>
              {b.shortLabel}
            </span>
          </div>
          <div className={styles.frameReset}>
            <div data-theme={b.key} className={styles.frame}>
              <div className={styles.screen} style={rowStyle}>
                <ShippingOptions brand={b.key} methods={rowMethods} defaultMethodId="express" />
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )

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

        {recommended && (
          <div className={styles.toggles}>
            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading}>Badge</span>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={finalShowBadge}
                  onChange={(e) => setFinalShowBadge(e.target.checked)}
                  className={styles.checkboxInput}
                />
                Show badge
              </label>
            </div>

            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="final-line-heading">
                Line text
              </span>
              <div className={styles.versions} role="group" aria-labelledby="final-line-heading">
                {FINAL_LINE_FONTS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={finalLineFont === f.key}
                    onClick={() => {
                      setFinalLineFont(f.key)
                      setFinalIconSize(f.iconSize)
                    }}
                    className={`${styles.version} ${finalLineFont === f.key ? styles.versionOn : ''}`}
                  >
                    <span className={styles.versionLabel}>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="final-icon-heading">
                Icon size
              </span>
              <div className={styles.versions} role="group" aria-labelledby="final-icon-heading">
                {FINAL_ICON_SIZES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    aria-pressed={finalIconSize === s.key}
                    onClick={() => setFinalIconSize(s.key)}
                    className={`${styles.version} ${finalIconSize === s.key ? styles.versionOn : ''}`}
                  >
                    <span className={styles.versionLabel}>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toggleGroup}>
              <span className={styles.toggleHeading} id="final-color-heading">
                Line color
              </span>
              <div className={styles.colorEditor} role="group" aria-labelledby="final-color-heading">
                <label className={styles.colorField}>
                  <input
                    type="color"
                    value={finalLineColor}
                    onChange={(e) => setFinalLineColor(e.target.value)}
                    className={styles.colorSwatch}
                  />
                  <span className={styles.colorText}>
                    <span className={styles.colorLabel}>Text (background at 10%)</span>
                    <span className={styles.colorHex}>{finalLineColor.toUpperCase()}</span>
                  </span>
                </label>
                {finalLineColor !== FINAL_LINE_COLOR && (
                  <button
                    type="button"
                    onClick={() => setFinalLineColor(FINAL_LINE_COLOR)}
                    className={styles.resetButton}
                  >
                    Reset color
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {recommended && (
          <div className={styles.toggleGroup}>
            <span className={styles.toggleHeading} id="final-content-heading">
              Content
            </span>
            <div className={styles.copyEditor} role="group" aria-labelledby="final-content-heading">
              <Field
                variant="floating"
                label="Line"
                value={finalLine}
                onChange={(e) => setFinalLineText(e.target.value)}
                hint="Empty hides the line"
                className={styles.copyField}
              />
              {finalShowBadge && (
                <Field
                  variant="floating"
                  label="Badge"
                  value={finalBadge}
                  onChange={(e) => setFinalBadgeText(e.target.value)}
                  hint="Empty hides the badge"
                  className={styles.copyField}
                />
              )}
              {finalCopyEdited && (
                <button
                  type="button"
                  onClick={() => {
                    setFinalLineText(null)
                    setFinalBadgeText(null)
                  }}
                  className={styles.resetButton}
                >
                  Reset text
                </button>
              )}
            </div>
          </div>
        )}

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

            {design === 'v2' && (
              <div className={styles.toggleGroup}>
                <span className={styles.toggleHeading} id="line-heading">
                  Line
                </span>
                <div className={styles.versions} role="group" aria-labelledby="line-heading">
                  {V2_LINES.map((l) => (
                    <button
                      key={l.key}
                      type="button"
                      aria-pressed={v2Line === l.key}
                      onClick={() => setV2Line(l.key)}
                      className={`${styles.version} ${v2Line === l.key ? styles.versionOn : ''}`}
                    >
                      <span className={styles.versionLabel}>{l.label}</span>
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
              <span className={styles.toggleHeading} id="scope-heading">
                Show on
              </span>
              <div className={styles.versions} role="group" aria-labelledby="scope-heading">
                {METHOD_SCOPES.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={methodScope === m.key}
                    onClick={() => setMethodScope(m.key)}
                    className={`${styles.version} ${methodScope === m.key ? styles.versionOn : ''}`}
                  >
                    <span className={styles.versionLabel}>{m.label}</span>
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
        {(customText || customColor || customBadge) && (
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

            {customBadge && (
              <div className={styles.colorEditor} role="group" aria-label="Custom badge color">
                {(
                  [
                    ['text', 'Badge text'],
                    ['background', 'Badge background'],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className={styles.colorField}>
                    <input
                      type="color"
                      value={badgeColors[field]}
                      onChange={(e) => setBadgeColor(field, e.target.value)}
                      className={styles.colorSwatch}
                    />
                    <span className={styles.colorText}>
                      <span className={styles.colorLabel}>{label}</span>
                      <span className={styles.colorHex}>{badgeColors[field].toUpperCase()}</span>
                    </span>
                  </label>
                ))}
                {badgeColorsEdited && (
                  <button
                    type="button"
                    onClick={() => setBadgeColors(DEFAULT_CUSTOM_COLORS)}
                    className={styles.resetButton}
                  >
                    Reset badge
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {renderRow(methods, screenStyle)}
    </main>
  )
}
