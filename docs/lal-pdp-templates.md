# Lime & Lou PDP templates

What a LAL product page can look like today, which products use each layout, and the plan for the new
sticky-preview template. The list in code is `app/[brand]/_config/lalPdpTemplates.ts` — move a product
to another template by changing its id set there.

## Templates in use

| Template | Products | Form component | What it does |
|---|---|---|---|
| **Music Memories** | 1, 16, 17, 19 | `MusicMemoriesCustomizer` | Song, artist, occasion, names; two steps (Personalize, Frame Options); a live preview drawn on the page; View in Room. Also the LAL product on the final flows (`/lal/product/final-flow/v1`, `v2`, `v3`, `poc`). |
| **AI Preview** (Pop Your Memories) | 2 | `AIPreviewCustomizer` | Upload a photo and the page generates the pop-art preview. Draws its own gallery and layout. |
| **Photo Canvas** | every other product (4–15, 18) | `LalCanvasCustomizer` | Upload a photo, frame, size, two text lines. Customize Now opens the preview popup; the saved preview joins the gallery. Black frame picked on load, one price per size. |
| **Photo Canvas – Sticky Preview** (new) | 3 | `LalCanvasCustomizer` with `stickyPreview` | Photo Canvas plus the changes below. |

Photo Canvas has three per-product variants, set by id: free preview by email (7: the strip in place of
the revisions card, single or multiple photos, straight to the bag), size-only View in Room (5), and
the nested items drawer (15).

## The new template: Photo Canvas – Sticky Preview

On `/lal/product/3`. The page as it was stays at `/lal/product/3a` for comparison.

| | Photo Canvas | Sticky Preview |
|---|---|---|
| Mobile order | Gallery, then breadcrumbs, name, price, reviews | Breadcrumbs, name, price, reviews, then the gallery |
| Mobile gallery | Scrolls away | Sticks at the top while the form scrolls under it; leaves with the main button |
| Header | Sticky | Scrolls away at every width; slides back in once the shopper has scrolled up about a screen and a half, and leaves again on any scroll down |
| Topline (promo bar) | None | Sticky by default; the header's Topline switch sets it to scroll away or off (`?topline=show`, `?topline=hide`) |
| Desktop | Gallery and form side by side | The same; both hold just under the sticky topline |
| Frame on load | Black | None picked; the preview is shown in a white frame, as the product photos are |
| Frames | Black, White, Walnut, Gold, No Frame | Black, Natural, Walnut, White, No Frame (the live site's names and order) |
| Price | Size only | Size plus frame |
| Before Add to Bag | Photo required | Photo and a frame (or No Frame) required |

Prices (`PRICED_SIZES` in `LalCanvasCustomizer.tsx`) are the live Canvas print prices of Custom Oil
Painting-Style Canvas – Beyond The Brush, read on 31 Dec 2026, before promo codes. All four frames cost
the same; what a frame adds depends on the size.

| Size | No Frame | Any frame | Frame adds |
|---|---|---|---|
| XS | $111 | $136 | $25 |
| S | $121 | $176 | $55 |
| M | $141 | $216 | $75 |
| L | $176 | $271 | $95 |
| XL | $286 | $326 | $40 |

Finish: Canvas Print, or Hand-Painted Brushstrokes (+$40 at every size; a separate product page on the
live site, one page here). Upgrade: on the canvas print only, "Real Oil Paint Texture, Applied by Hand",
+$50 — added to the subtotal and the bag, not to the price by the name, as on the live site.
The finish swatches (`public/images/lal/finish/`) are cropped from a screenshot of the live page — replace with the source files when available. The upgrade card has no picture.

To put another product on the template, add its id to `STICKY_PREVIEW_PRODUCT_IDS`. It is planned for
every product where we transform the photo: oil painting, watercolor and sketch.

## Coworker's requests, one by one

| # | Request | Status |
|---|---|---|
| 1a | Sticky preview on mobile | Done: the gallery sticks under the topline. |
| 1b | The image gets smaller as the customer scrolls down | Done on mobile: the pinned gallery scales down to half its size (`STICKY_PREVIEW_MIN_SCALE` in `ProductDetailPageClient.tsx`). |
| 1c | A button on the image opens a popup with the large image | Not started. |
| 1d | Header not sticky scrolling down, only scrolling up | Done: it slides back in after a sustained scroll up, not on the first nudge (`LATE_REVEAL_SCREENS` in `Header.tsx`). |
| 2 | Photo upload area: button, copy, look | Not started. Needs the agreed copy and layout. |
| 3a | No frame selected on load | Done. |
| 3b | Until they choose, the preview shows the painting without a frame, maybe with a note | Decided otherwise: always shown in a frame (white) to encourage the upgrade from No Frame, with a note under the swatches. |
| 3c | A frame or No Frame must be chosen before adding to the bag | Done: an error on the frame field, scrolled into view. From the preview popup the button reads Choose a Frame. |
| 3d | The preview changes to match the choice | Done, once a preview exists. |
| 3e | The price updates with the frame | Done, with the live site's prices. |
| 4a | Edit popup with Horizontal / Vertical | Not started. There is no Edit popup on this page yet. |
| 4b | The preview follows the orientation | Not started. |
| 4c | The orientation visible outside the popup, built into the add photo button | Not started. |
