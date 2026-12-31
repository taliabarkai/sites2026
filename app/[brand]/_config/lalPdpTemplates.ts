/**
 * Lime & Lou's PDP templates — every layout a LAL product page can take, and
 * which products use each. One place to see what there is and to move a product
 * from one template to another. Described in docs/lal-pdp-templates.md.
 */
import { MUSIC_MEMORIES_PRODUCT_IDS } from './viewInRoomDemo'

export type LalPdpTemplateId = 'music-memories' | 'ai-preview' | 'photo-canvas' | 'photo-canvas-sticky'

export interface LalPdpTemplate {
  id: LalPdpTemplateId
  name: string
  /** The component that draws the form (app/[brand]/product or _components) */
  component: string
  summary: string
  /** `default`: every LAL product no other template claims */
  productIds: number[] | 'default'
}

/** Pop Your Memories: the AI-preview customizer owns its own preview and layout */
export const AI_PREVIEW_PRODUCT_IDS = new Set([2])

/**
 * The sticky-preview template: products where we transform the shopper's photo
 * (watercolor now; oil painting and sketch next — add their ids here).
 */
export const STICKY_PREVIEW_PRODUCT_IDS = new Set([3])

/** The sticky-preview template's finishes */
export type LalFinish = 'canvas' | 'hand'

/**
 * The sticky-preview template's gallery: each finish has its own photos, and
 * the gallery follows the finish picked. Files: public/images/lal/gallery/.
 */
const finishGallery = (folder: string): string[] =>
  Array.from({ length: 8 }, (_, i) => `/images/lal/gallery/${folder}/${String(i + 1).padStart(2, '0')}.jpg`)

export const STICKY_PREVIEW_GALLERY: Record<LalFinish, string[]> = {
  canvas: finishGallery('canvas-print'),
  hand:   finishGallery('hand-painted'),
}

export const LAL_PDP_TEMPLATES: LalPdpTemplate[] = [
  {
    id: 'music-memories',
    name: 'Music Memories',
    component: 'MusicMemoriesCustomizer',
    summary: 'Song-based canvas: two steps (Personalize, Frame Options), a drawn live preview, View in Room.',
    productIds: [...MUSIC_MEMORIES_PRODUCT_IDS],
  },
  {
    id: 'ai-preview',
    name: 'AI Preview (Pop Your Memories)',
    component: 'AIPreviewCustomizer',
    summary: 'Upload a photo and the page generates the pop-art preview itself; owns its gallery and layout.',
    productIds: [...AI_PREVIEW_PRODUCT_IDS],
  },
  {
    id: 'photo-canvas-sticky',
    name: 'Photo Canvas – Sticky Preview',
    component: 'LalCanvasCustomizer (stickyPreview)',
    summary: 'Photo Canvas with the gallery sticky on mobile, the product info above it, a sticky topline in place of the header, and a frame the shopper must choose (priced).',
    productIds: [...STICKY_PREVIEW_PRODUCT_IDS],
  },
  {
    id: 'photo-canvas',
    name: 'Photo Canvas',
    component: 'LalCanvasCustomizer',
    summary: 'Upload a photo, pick frame and size, two text lines; Customize Now opens the preview popup.',
    productIds: 'default',
  },
]

export const isStickyPreviewProduct = (brand: string, productId: number): boolean =>
  brand === 'lal' && STICKY_PREVIEW_PRODUCT_IDS.has(productId)

export function lalPdpTemplateFor(productId: number): LalPdpTemplate {
  return LAL_PDP_TEMPLATES.find((t) => t.productIds !== 'default' && t.productIds.includes(productId))
    ?? LAL_PDP_TEMPLATES.find((t) => t.productIds === 'default')!
}
