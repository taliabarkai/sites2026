import { DEFAULT_SHIPPING_METHODS, type ShippingBadge, type ShippingMethod } from './ShippingOptions'

/**
 * The shipping designs compared on /[brand]/shipping-options, as presets the
 * bag page can switch between (`?shipdesign=v2-dark`). Recommended is what
 * the component draws by default.
 */
export const SHIPPING_DESIGN_PARAM = 'shipdesign'

const GUARANTEED = 'Guaranteed Delivery by Christmas'
const ARRIVES = 'Arrives by Christmas'

const badge = (text: string, tone: ShippingBadge['tone']): Pick<ShippingMethod, 'badge'> => ({
  badge: { text, tone, withGiftIcon: true },
})

export const SHIPPING_DESIGNS = [
  { value: 'recommended', label: 'Recommended', christmas: badge(ARRIVES, 'subtle') },
  { value: 'v1-light', label: 'V1 – Guaranteed, light', christmas: badge(GUARANTEED, 'subtle') },
  { value: 'v1-dark', label: 'V1 – Guaranteed, dark', christmas: badge(GUARANTEED, 'solid') },
  { value: 'v1-arrives-dark', label: 'V1 – Arrives, dark', christmas: badge(ARRIVES, 'solid') },
  {
    value: 'v2-light',
    label: 'V2 – Badge + line, light',
    christmas: { ...badge(ARRIVES, 'subtle'), guarantee: GUARANTEED },
  },
  {
    value: 'v2-dark',
    label: 'V2 – Badge + line, dark',
    christmas: { ...badge(ARRIVES, 'solid'), guarantee: GUARANTEED },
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

export function readShippingDesign(params: { get(name: string): string | null }): ShippingDesign {
  const raw = params.get(SHIPPING_DESIGN_PARAM)?.toLowerCase()
  return SHIPPING_DESIGNS.find((d) => d.value === raw)?.value ?? 'recommended'
}

/** Free and Express, both arriving before Christmas, marked the design's way */
export function shippingMethodsFor(design: ShippingDesign): ShippingMethod[] {
  const { christmas } = SHIPPING_DESIGNS.find((d) => d.value === design)!
  return DEFAULT_SHIPPING_METHODS.map(({ badge: _badge, ...m }) => ({ ...m, ...christmas }))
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
