import { DEFAULT_SHIPPING_METHODS, type ShippingBadge, type ShippingMethod } from './ShippingOptions'

/**
 * The shipping designs compared on /[brand]/shipping-options, as presets the
 * bag page can switch between (`?shipdesign=v2`). Recommended is what the
 * component draws by default. Each is drawn light; `?shiptone=dark` makes
 * the badge (or V3's tag) the solid green with white text.
 */
export const SHIPPING_DESIGN_PARAM = 'shipdesign'

const GUARANTEED = 'Guaranteed Delivery by Christmas'
const ARRIVES = 'Arrives by Christmas'

const badge = (text: string): Pick<ShippingMethod, 'badge'> => ({
  badge: { text, tone: 'subtle', withGiftIcon: true },
})

export const SHIPPING_DESIGNS = [
  { value: 'recommended', label: 'Recommended', christmas: badge(ARRIVES) },
  { value: 'v1-guaranteed', label: 'V1 – Guaranteed', christmas: badge(GUARANTEED) },
  {
    value: 'v2',
    label: 'V2 – Badge + line',
    // The gift icon on the green line, not the badge
    christmas: {
      badge: { text: ARRIVES, tone: 'subtle', withGiftIcon: false },
      guarantee: GUARANTEED,
      guaranteeWithGiftIcon: true,
    },
  },
  {
    value: 'v3-text',
    label: 'V3 – Line, text only',
    christmas: { guarantee: GUARANTEED, guaranteeStyle: { tone: 'plain', withGiftIcon: true } },
  },
  {
    value: 'v3-background',
    label: 'V3 – Line with background',
    christmas: { guarantee: GUARANTEED, guaranteeStyle: { tone: 'subtle', withGiftIcon: true } },
  },
] as const satisfies readonly { value: string; label: string; christmas: Partial<ShippingMethod> }[]

export type ShippingDesign = (typeof SHIPPING_DESIGNS)[number]['value']

/** Links made before the Light / Dark toggle, when the tone was part of the design */
const OLD_DESIGNS: Record<string, { design: ShippingDesign; tone: ShippingTone }> = {
  'v1-light': { design: 'v1-guaranteed', tone: 'light' },
  'v1-dark': { design: 'v1-guaranteed', tone: 'dark' },
  'v1-arrives-dark': { design: 'recommended', tone: 'dark' },
  'v2-light': { design: 'v2', tone: 'light' },
  'v2-dark': { design: 'v2', tone: 'dark' },
}

export function readShippingDesign(params: { get(name: string): string | null }): ShippingDesign {
  const raw = params.get(SHIPPING_DESIGN_PARAM)?.toLowerCase() ?? ''
  return SHIPPING_DESIGNS.find((d) => d.value === raw)?.value ?? OLD_DESIGNS[raw]?.design ?? 'recommended'
}

/** Light: the pale green with dark green text. Dark: the solid green with white text */
export const SHIPPING_TONE_PARAM = 'shiptone'

export const SHIPPING_TONES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const

export type ShippingTone = (typeof SHIPPING_TONES)[number]['value']

export function readShippingTone(params: { get(name: string): string | null }): ShippingTone {
  const raw = params.get(SHIPPING_TONE_PARAM)?.toLowerCase()
  return (
    SHIPPING_TONES.find((t) => t.value === raw)?.value ??
    OLD_DESIGNS[params.get(SHIPPING_DESIGN_PARAM)?.toLowerCase() ?? '']?.tone ??
    'light'
  )
}

/** The methods that carry the Christmas mark: only Urgent is guaranteed in time */
const CHRISTMAS_METHOD_IDS: readonly string[] = ['urgent']

/** Free, Express and Urgent; only Urgent marked, the design's way */
export function shippingMethodsFor(design: ShippingDesign, tone: ShippingTone = 'light'): ShippingMethod[] {
  const { christmas } = SHIPPING_DESIGNS.find((d) => d.value === design)!
  const toneFor = (t: ShippingBadge['tone']): ShippingBadge['tone'] => (tone === 'dark' && t === 'subtle' ? 'solid' : t)
  const marked: Partial<ShippingMethod> = { ...christmas }
  if (marked.badge) marked.badge = { ...marked.badge, tone: toneFor(marked.badge.tone) }
  if (marked.guaranteeStyle)
    marked.guaranteeStyle = { ...marked.guaranteeStyle, tone: toneFor(marked.guaranteeStyle.tone) }
  return DEFAULT_SHIPPING_METHODS.map(({ badge: _badge, ...m }) =>
    CHRISTMAS_METHOD_IDS.includes(m.id) ? { ...m, ...marked } : m,
  )
}

/** The two designs offered side by side; the rest go under Other */
export const SHIPPING_DESIGN_OPTIONS = [
  { value: 'recommended', label: 'Option 1' },
  { value: 'v3-background', label: 'Option 2' },
] as const satisfies readonly { value: ShippingDesign; label: string }[]

/**
 * The type scale of the badge (and V3's line tag), `?shipfont=paragraph3`;
 * Text 4 (12px) by default.
 * The padding grows with the type: a smaller badge sits tighter, a larger
 * one gets more room, and a card that starts below its badge moves with it.
 */
export const SHIPPING_FONT_PARAM = 'shipfont'

export const SHIPPING_FONTS = [
  { value: 'text4', label: 'Text 4' },
  { value: 'text2', label: 'Text 2' },
  { value: 'paragraph3', label: 'Paragraph 3' },
] as const

export type ShippingFont = (typeof SHIPPING_FONTS)[number]['value']

export function readShippingFont(params: { get(name: string): string | null }): ShippingFont {
  const raw = params.get(SHIPPING_FONT_PARAM)?.toLowerCase()
  return SHIPPING_FONTS.find((f) => f.value === raw)?.value ?? 'text4'
}

const SPACING_BY_FONT: Record<ShippingFont, { padding: string; offset: string; priceGap: string }> = {
  text4: {
    padding: 'calc(var(--spacing-xxxs) / 2) var(--spacing-xxs)',
    offset: 'calc(var(--spacing-sm) + var(--spacing-xs))',
    priceGap: 'var(--spacing-xxs)',
  },
  text2: {
    padding: 'var(--spacing-xxxs) var(--spacing-xs)',
    offset: 'calc(var(--spacing-lg) + var(--spacing-xs))',
    priceGap: 'var(--spacing-xs)',
  },
  paragraph3: {
    padding: 'calc(var(--spacing-xxxs) * 1.5) var(--spacing-sm)',
    offset: 'calc(var(--spacing-xl) + var(--spacing-xs))',
    priceGap: 'var(--spacing-lg)',
  },
}

/** The CSS variables that set the badge's type and padding; put them on (or above) the component */
export function shippingFontStyle(scale: ShippingFont): Record<string, string> {
  const { padding, offset, priceGap } = SPACING_BY_FONT[scale]
  return {
    ...Object.fromEntries(
      ['font-family', 'font-size', 'line-height', 'letter-spacing', 'text-transform', 'font-weight'].map((p) => [
        `--shipping-badge-${p}`,
        `var(--typography-rules-${scale}-${p})`,
      ]),
    ),
    '--shipping-badge-padding': padding,
    '--shipping-badge-offset': offset,
    '--shipping-badge-price-gap': priceGap,
  }
}

/**
 * The guarantee line's own size, apart from the corner badge: its type and
 * padding at that scale. Unset, the line follows shippingFontStyle
 */
export function shippingLineFontStyle(scale: ShippingFont): Record<string, string> {
  return {
    ...Object.fromEntries(
      ['font-family', 'font-size', 'line-height', 'letter-spacing', 'text-transform', 'font-weight'].map((p) => [
        `--shipping-line-${p}`,
        `var(--typography-rules-${scale}-${p})`,
      ]),
    ),
    '--shipping-line-padding': SPACING_BY_FONT[scale].padding,
  }
}

/**
 * The bag page's Christmas topline (`?shipbar=light`): Dark is the solid
 * delivery-guarantee green with white text, Light the pale green with the
 * dark green text — the two badge styles.
 */
export const SHIPPING_BAR_PARAM = 'shipbar'

export const SHIPPING_BARS = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
] as const

export type ShippingBar = (typeof SHIPPING_BARS)[number]['value']

export function readShippingBar(params: { get(name: string): string | null }): ShippingBar {
  const raw = params.get(SHIPPING_BAR_PARAM)?.toLowerCase()
  return SHIPPING_BARS.find((b) => b.value === raw)?.value ?? 'dark'
}
