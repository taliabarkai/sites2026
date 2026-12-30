import type { WallArt } from './ViewInRoom'
import { DEPTH_IN, IN, bodyFaces } from './buildWallArtGlb'

/**
 * View in Room V2, iPhone: the same flat canvas as buildWallArtGlb, written as
 * Apple's USDZ for AR Quick Look — with the anchoring model-viewer leaves out
 * for wall art. "Anchor to a vertical plane" makes Quick Look wait for a wall
 * and hang the art flat on it.
 *
 * In-AR editor: Quick Look takes no buttons of ours, but it plays Apple's
 * tap behaviors (Preliminary_Behavior). So the file holds every size × look
 * combination — a look is a material, and for Canvas each frame color — each
 * with rows of chips hung on the wall under the art (material, size, then the
 * Canvas frame colors; drawn like the brand's own buttons and swatches);
 * tapping a chip hides this combination and shows the one it names. Only one
 * is visible at a time.
 *
 * A USDZ is an uncompressed zip: the scene as USDA text first, then the
 * textures, each file's data starting on a 64-byte boundary.
 */

/** Which local axis points out of the wall in Quick Look: +Y (what Quick Look expects, tested on iPhone); 'z' is the old test switch (?qlface=z) */
export type QuickLookFacing = 'z' | 'y'

/** The in-AR editor's choices: every size we sell, the materials, and the frame colors (Canvas only) */
export interface UsdzEditor {
  sizes: { label: string; widthIn: number; heightIn: number }[]
  sizeIndex: number
  /** `none`: No Frame (the art runs to the edge; hex is the canvas's sides) */
  frames: { label: string; hex: string; none?: boolean }[] | null
  frameIndex: number
  /** Canvas, Metal, Acrylic: the frame colors above belong to Canvas */
  materials?: { label: string; material: WallArt['material']; edgeHex: string }[] | null
  materialIndex?: number
  /** Final V2: the record's center colors, each with the artwork drawn in it */
  centers?: { label: string; hex: string; src: string }[] | null
  centerIndex?: number
}

/** One look of the piece: its material and edge color (for Canvas, which frame color) */
interface Look { material: WallArt['material']; hex: string; frame: number | null; mat: number; center: number; frameless?: boolean }

const n = (v: number) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(5))
const vec = (p: number[]) => `(${p.map(n).join(', ')})`
const list = (ps: number[][]) => `[${ps.map(vec).join(', ')}]`
const rgbOf = (hex: string) => {
  let h = hex.replace('#', '')
  // #rgb is #rrggbb (a short one gave NaN, and Quick Look won't open a file with one)
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}

// Chips, in meters on the wall: a fixed real size, whatever the art's size —
// big enough to read and tap from a couple of steps back (14 × 6 cm)
export const SIZE_W = 0.14, SIZE_H = 0.06, SWATCH = 0.06, CHIP_GAP = 0.02, ROW_GAP = 0.03, BELOW_ART = 0.06, CHIP_Z = 0.004
// A heading above each row of chips: Material, Size, Frame Color, Center Color (text only, not tappable)
export const LABEL_W = 0.4, LABEL_H = 0.03, LABEL_GAP = 0.012
export const ROW_LABELS = { Mat: 'Material', Size: 'Size', Frame: 'Frame Color', Center: 'Center Color' } as const
// Texture pixels per meter on the wall: sharp from arm's length
const PX_PER_M = 6000

/** The brand's own buttons, colors and font, read off the page, to draw the chips with */
function chipTheme() {
  const el = document.querySelector('[data-theme]') ?? document.body
  const css = getComputedStyle(el)
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return {
    onFill: token('--buttons-primary-background', 'black'),
    onText: token('--buttons-primary-text', 'white'),
    offFill: token('--buttons-secondary-background', 'white'),
    offText: token('--buttons-secondary-text', 'black'),
    border: token('--border-color', 'lightgrey'),
    ring: token('--colors-text', 'black'),
    muted: token('--colors-text-secondary', 'grey'),
    radius: parseFloat(token('--buttons-secondary-border-radius', '0')) || 0,
    font: token('--font-family-main-regular', css.fontFamily || 'sans-serif'),
    bold: token('--font-family-main-bold', token('--font-family-main-regular', css.fontFamily || 'sans-serif')),
  }
}

async function toPng(c: HTMLCanvasElement): Promise<Uint8Array> {
  return encode(c, 'image/png')
}

async function encode(c: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality?: number): Promise<Uint8Array> {
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, type, quality))
  if (!blob) throw new Error('texture encode failed')
  return new Uint8Array(await blob.arrayBuffer())
}

// A print over this many bytes as PNG is a photo (a painted portrait, say): it goes in as JPEG.
// Quick Look won't open a file that's too big ("Object could not be opened") — a photo's PNG
// alone was ~2 MB. Flat designs (Music Memories) stay PNG: smaller that way, and crisp.
const PRINT_PNG_MAX_BYTES = 600_000

function canvas2d(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.round(w); c.height = Math.round(h)
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('no 2d context')
  return { c, ctx }
}

/** A size chip, cut like the brand's buttons: filled when it's the current choice, a fine outline when not */
export async function sizeChipTexture(label: string, on: boolean): Promise<Uint8Array> {
  const t = chipTheme()
  const w = SIZE_W * PX_PER_M, h = SIZE_H * PX_PER_M
  const { c, ctx } = canvas2d(w, h)
  await document.fonts?.load(`${h * 0.36}px ${t.font}`).catch(() => {})
  const line = h * 0.04
  ctx.fillStyle = on ? t.onFill : t.offFill
  ctx.strokeStyle = on ? t.onFill : t.border
  ctx.lineWidth = line
  ctx.beginPath()
  ctx.roundRect(line / 2, line / 2, w - line, h - line, t.radius * (PX_PER_M / 3780))
  ctx.fill(); ctx.stroke()
  ctx.fillStyle = on ? t.onText : t.offText
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${h * 0.36}px ${t.font}`
  ctx.fillText(label, w / 2, h / 2 + h * 0.02, w * 0.85)
  return toPng(c)
}

/** A row's heading, in the brand's text color and bold font, centered on a transparent strip */
export async function rowLabelTexture(text: string): Promise<Uint8Array> {
  const t = chipTheme()
  const w = LABEL_W * PX_PER_M, h = LABEL_H * PX_PER_M
  const { c, ctx } = canvas2d(w, h)
  await document.fonts?.load(`${h * 0.7}px ${t.bold}`).catch(() => {})
  ctx.fillStyle = t.ring
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${h * 0.7}px ${t.bold}`
  ctx.fillText(text, w / 2, h / 2 + h * 0.03, w)
  return toPng(c)
}

/** A frame swatch, like the page's: a color dot, ringed when it's the current choice. Transparent round it. `none`: No Frame, struck through */
export async function swatchTexture(hex: string, on: boolean, none = false): Promise<Uint8Array> {
  const t = chipTheme()
  const px = SWATCH * PX_PER_M
  const { c, ctx } = canvas2d(px, px)
  const r = px / 2, ring = px * 0.045
  if (on) {
    ctx.strokeStyle = t.ring
    ctx.lineWidth = ring
    ctx.beginPath(); ctx.arc(r, r, r - ring / 2, 0, Math.PI * 2); ctx.stroke()
  }
  ctx.fillStyle = hex
  ctx.beginPath(); ctx.arc(r, r, r - ring * 2.2, 0, Math.PI * 2); ctx.fill()
  // A light color still needs an edge to read on a light wall
  ctx.strokeStyle = t.border
  ctx.lineWidth = px * 0.02
  ctx.stroke()
  if (none) {
    // The strike, top left to bottom right, inside the dot
    const d = (r - ring * 2.2) * Math.SQRT1_2
    ctx.strokeStyle = t.muted
    ctx.lineWidth = px * 0.035
    ctx.beginPath(); ctx.moveTo(r - d, r - d); ctx.lineTo(r + d, r + d); ctx.stroke()
  }
  return toPng(c)
}

function quadMesh(name: string, x0: number, x1: number, y0: number, y1: number, z: number, material: string): string {
  const pts = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]
  return `
        def Mesh "${name}" (
            prepend apiSchemas = ["MaterialBindingAPI"]
        )
        {
            int[] faceVertexCounts = [4]
            int[] faceVertexIndices = [0, 1, 2, 3]
            normal3f[] normals = ${list(pts.map(() => [0, 0, 1]))} (
                interpolation = "vertex"
            )
            point3f[] points = ${list(pts)}
            texCoord2f[] primvars:st = [(0, 0), (1, 0), (1, 1), (0, 1)] (
                interpolation = "vertex"
            )
            uniform token subdivisionScheme = "none"
            rel material:binding = </Root/Materials/${material}>
        }`
}

// Metal and Acrylic: a hairline edge on the front (2px of the page's 768px-wide texture)
const PRINT_EDGE = 2 / 768
// The print's pixels: the page's texture size (3:4, every size we sell)
const PRINT_W = 768, PRINT_H = 1024

/** The artwork alone, filling the print: PNG, or JPEG for a photo (see PRINT_PNG_MAX_BYTES) */
async function printTexture(src: string | null): Promise<{ data: Uint8Array; ext: 'png' | 'jpg' }> {
  const { c, ctx } = canvas2d(PRINT_W, PRINT_H)
  if (src) {
    const img = new Image()
    img.src = src
    await img.decode()
    ctx.drawImage(img, 0, 0, PRINT_W, PRINT_H)
  }
  const png = await toPng(c)
  if (png.byteLength <= PRINT_PNG_MAX_BYTES) return { data: png, ext: 'png' }
  return { data: await encode(c, 'image/jpeg', 0.9), ext: 'jpg' }
}

function artMeshes(widthIn: number, heightIn: number, material: WallArt['material'], print: string, edge: string, frameless = false): string {
  const W = widthIn * IN, H = heightIn * IN, D = DEPTH_IN[material] * IN
  const x0 = -W / 2, x1 = W / 2, y0 = 0, y1 = H, z0 = 0, z1 = D
  const faces = bodyFaces(x0, x1, y0, y1, z0, z1)
  const bodyPts = faces.flatMap(([corners]) => corners)
  const bodyNor = faces.flatMap(([corners, nrm]) => corners.map(() => nrm))
  // The front's border in the frame or edge color, the print inside it — the same proportions
  // as the page's texture (a canvas's frame is 6% of its width), so one print serves every look
  const b = material === 'canvas' && !frameless ? W * 0.06 : W * PRINT_EDGE
  return `${quadMesh('Front', x0 + b, x1 - b, y0 + b, y1 - b, z1, print)}
${quadMesh('FrontEdgeBottom', x0, x1, y0, y0 + b, z1, edge)}
${quadMesh('FrontEdgeTop', x0, x1, y1 - b, y1, z1, edge)}
${quadMesh('FrontEdgeLeft', x0, x0 + b, y0 + b, y1 - b, z1, edge)}
${quadMesh('FrontEdgeRight', x1 - b, x1, y0 + b, y1 - b, z1, edge)}

        def Mesh "Body" (
            prepend apiSchemas = ["MaterialBindingAPI"]
        )
        {
            int[] faceVertexCounts = [${faces.map(() => 4).join(', ')}]
            int[] faceVertexIndices = [${bodyPts.map((_, i) => i).join(', ')}]
            normal3f[] normals = ${list(bodyNor)} (
                interpolation = "vertex"
            )
            point3f[] points = ${list(bodyPts)}
            uniform token subdivisionScheme = "none"
            rel material:binding = </Root/Materials/${edge}>
        }`
}

/** Left edges of a centered row of chips */
const rowXs = (count: number, width: number) => {
  const total = count * width + (count - 1) * CHIP_GAP
  return Array.from({ length: count }, (_, i) => -total / 2 + i * (width + CHIP_GAP))
}

function texturedMaterial(name: string, file: string, roughness: number, cutout = false): string {
  return `
        def Material "${name}"
        {
            token outputs:surface.connect = </Root/Materials/${name}/Surface.outputs:surface>

            def Shader "Surface"
            {
                uniform token info:id = "UsdPreviewSurface"
                color3f inputs:diffuseColor.connect = </Root/Materials/${name}/Tex.outputs:rgb>${cutout ? `
                float inputs:opacity.connect = </Root/Materials/${name}/Tex.outputs:a>
                float inputs:opacityThreshold = 0.5` : ''}
                float inputs:roughness = ${roughness}
                float inputs:metallic = 0
                int inputs:useSpecularWorkflow = 0
                token outputs:surface
            }

            def Shader "St"
            {
                uniform token info:id = "UsdPrimvarReader_float2"
                float2 inputs:fallback = (0, 0)
                string inputs:varname = "st"
                float2 outputs:result
            }

            def Shader "Tex"
            {
                uniform token info:id = "UsdUVTexture"
                asset inputs:file = @${file}@
                float2 inputs:st.connect = </Root/Materials/${name}/St.outputs:result>
                token inputs:sourceColorSpace = "sRGB"
                token inputs:wrapS = "clamp"
                token inputs:wrapT = "clamp"
                float3 outputs:rgb${cutout ? `
                float outputs:a` : ''}
            }
        }`
}

function edgeMaterial(name: string, hex: string, material: WallArt['material']): string {
  // Metal: a soft sheen. Acrylic: glossy, with a clear coat. Canvas: matte
  const roughness = material === 'metal' ? 0.35 : material === 'acrylic' ? 0.12 : 0.7
  const metallic = material === 'metal' ? 0.6 : 0
  return `
        def Material "${name}"
        {
            token outputs:surface.connect = </Root/Materials/${name}/Surface.outputs:surface>

            def Shader "Surface"
            {
                uniform token info:id = "UsdPreviewSurface"
                color3f inputs:diffuseColor = ${vec(rgbOf(hex))}
                float inputs:roughness = ${roughness}
                float inputs:metallic = ${metallic}${material === 'acrylic' ? `
                float inputs:clearcoat = 1
                float inputs:clearcoatRoughness = 0.04` : ''}
                int inputs:useSpecularWorkflow = 0
                token outputs:surface
            }
        }`
}

const visibility = (name: string, type: 'show' | 'hide', paths: string[]) => `
                def Preliminary_Action "${name}"
                {
                    rel affectedObjects = [${paths.map((p) => `<${p}>`).join(', ')}]
                    double duration = 0
                    token easeType = "none"
                    token info:id = "Visibility"
                    token motionType = "none"
                    double moveDistance = 0
                    token style = "basic"
                    token type = "${type}"
                }`

export async function buildWallArtUsdz(art: WallArt, facing: QuickLookFacing = 'y', editor?: UsdzEditor | null): Promise<Uint8Array> {
  // Without an editor: one combination, the shopper's current one
  const sizes = editor?.sizes.length ? editor.sizes : [{ label: '', widthIn: art.widthIn, heightIn: art.heightIn }]
  const frames = editor?.frames?.length ? editor.frames : [{ label: '', hex: art.edgeHex, none: art.frameless }]
  const mats = editor?.materials?.length ? editor.materials : null
  const showSizes = !!editor && sizes.length > 1
  const showFrames = !!editor && frames.length > 1
  const showMats = !!editor && !!mats && mats.length > 1
  const curS = showSizes ? editor.sizeIndex : 0
  const curF = showFrames ? editor.frameIndex : 0
  const curM = showMats ? editor.materialIndex ?? 0 : 0
  const centers = editor?.centers?.length ? editor.centers : null
  const showCenters = !!centers && centers.length > 1
  const curC = showCenters ? editor?.centerIndex ?? 0 : 0

  // The looks: each frame color of Canvas, then each other material (without a material row: the frame colors of the current one)
  // (Final V2: all of that once per center color)
  const looks: Look[] = []
  for (let center = 0; center < (showCenters && centers ? centers.length : 1); center++) {
    if (showMats && mats) {
      mats.forEach((m, mi) => {
        if (m.material === 'canvas') frames.forEach((fr, fi) => looks.push({ material: 'canvas', hex: fr.hex, frame: fi, mat: mi, center, frameless: fr.none }))
        else looks.push({ material: m.material, hex: m.edgeHex, frame: null, mat: mi, center })
      })
    } else {
      frames.forEach((fr, fi) => looks.push({ material: art.material, hex: fr.hex, frame: fi, mat: 0, center, frameless: fr.none }))
    }
  }
  // A material's look — for Canvas, with this frame color — in this center color
  const lookOf = (mat: number, frame: number, center = 0) => {
    const i = looks.findIndex((l) => l.mat === mat && (l.frame === null || l.frame === frame) && l.center === center)
    return i < 0 ? 0 : i
  }
  const curL = lookOf(curM, curF, curC)

  const enc = new TextEncoder()
  const textures: { name: string; data: Uint8Array }[] = []
  const materials: string[] = []

  // The print: the artwork alone, one per center color (one without them) — the frame or edge
  // color is geometry, so the looks share it. (Painting it in made a print per look: too big for
  // Quick Look once Final V2 multiplied the looks by the center colors.)
  const prints = showCenters && centers ? centers.map((c) => c.src) : [art.src]
  for (let c = 0; c < prints.length; c++) {
    const print = await printTexture(prints[c])
    const file = `textures/print_c${c}.${print.ext}`
    textures.push({ name: file, data: print.data })
    materials.push(texturedMaterial(`Print_c${c}`, file, 0.9))
  }
  for (let l = 0; l < looks.length; l++) materials.push(edgeMaterial(`Edge_${l}`, looks[l].hex, looks[l].material))
  const chipSets = [['Mat', mats ?? [], showMats], ['Size', sizes, showSizes], ['Frame', frames, showFrames], ['Center', centers ?? [], showCenters]] as const
  for (const [kind, items, show] of chipSets) {
    if (!show) continue
    const labelFile = `textures/label_${kind}.png`
    textures.push({ name: labelFile, data: await rowLabelTexture(ROW_LABELS[kind]) })
    materials.push(texturedMaterial(`Label_${kind}`, labelFile, 1, true))
    for (let i = 0; i < items.length; i++) {
      for (const on of [false, true]) {
        const name = `${kind}${i}_${on ? 'on' : 'off'}`
        const file = `textures/${name}.png`
        const data = kind === 'Frame' || kind === 'Center'
          ? await swatchTexture((items[i] as { hex: string }).hex, on, kind === 'Frame' && !!(items[i] as { none?: boolean }).none)
          : await sizeChipTexture(items[i].label, on)
        textures.push({ name: file, data })
        materials.push(texturedMaterial(name, file, 1, kind === 'Frame' || kind === 'Center'))
      }
    }
  }

  const base = '/Root/Scenes/Scene/WallArt'
  const behaviorsPath = '/Root/Scenes/Scene/Behaviors'
  const statePath = (s: number, l: number) => `${base}/S${s}_L${l}`
  const states: string[] = []
  const behaviors: string[] = []
  const hidden: string[] = []
  let id = 0

  for (let s = 0; s < sizes.length; s++) {
    for (let l = 0; l < looks.length; l++) {
      const look = looks[l]
      const path = statePath(s, l)
      if (s !== curS || l !== curL) hidden.push(path)
      const chips: string[] = []
      // Tapping a chip: hide this combination, show the one it names
      const onTap = (chip: string, toS: number, toL: number) => {
        const b = `${behaviorsPath}/Tap_${id++}`
        behaviors.push(`
            def Preliminary_Behavior "${b.split('/').pop()}"
            {
                rel triggers = [<${b}/Trigger>]
                rel actions = [<${b}/Swap>]
                uniform bool exclusive = 0

                def Preliminary_Trigger "Trigger"
                {
                    rel affectedObjects = [<${path}/${chip}>]
                    token info:id = "TapGesture"
                }

                def Preliminary_Action "Swap"
                {
                    rel actions = [<${b}/Hide>, <${b}/Show>]
                    token info:id = "Group"
                    bool loops = 0
                    int performCount = 1
                    token type = "parallel"
                }
${visibility('Hide', 'hide', [path])}
${visibility('Show', 'show', [statePath(toS, toL)])}
            }`)
      }
      let rowTop = -BELOW_ART
      // The row's heading, centered above it
      const heading = (kind: keyof typeof ROW_LABELS) => {
        chips.push(quadMesh(`${kind}Label`, -LABEL_W / 2, LABEL_W / 2, rowTop - LABEL_H, rowTop, CHIP_Z, `Label_${kind}`))
        rowTop -= LABEL_H + LABEL_GAP
      }
      // Material first: Canvas keeps the frame color it had (or the shopper's own)
      if (showMats && mats) {
        heading('Mat')
        rowXs(mats.length, SIZE_W).forEach((x, i) => {
          chips.push(quadMesh(`Mat${i}`, x, x + SIZE_W, rowTop - SIZE_H, rowTop, CHIP_Z, `Mat${i}_${i === look.mat ? 'on' : 'off'}`))
          if (i !== look.mat) onTap(`Mat${i}`, s, lookOf(i, look.frame ?? curF, look.center))
        })
        rowTop -= SIZE_H + ROW_GAP
      }
      if (showSizes) {
        heading('Size')
        rowXs(sizes.length, SIZE_W).forEach((x, i) => {
          chips.push(quadMesh(`Size${i}`, x, x + SIZE_W, rowTop - SIZE_H, rowTop, CHIP_Z, `Size${i}_${i === s ? 'on' : 'off'}`))
          if (i !== s) onTap(`Size${i}`, i, l)
        })
        rowTop -= SIZE_H + ROW_GAP
      }
      // Frame colors: Canvas only
      if (showFrames && look.frame !== null) {
        const f = look.frame
        heading('Frame')
        rowXs(frames.length, SWATCH).forEach((x, i) => {
          chips.push(quadMesh(`Frame${i}`, x, x + SWATCH, rowTop - SWATCH, rowTop, CHIP_Z, `Frame${i}_${i === f ? 'on' : 'off'}`))
          if (i !== f) onTap(`Frame${i}`, s, lookOf(look.mat, i, look.center))
        })
        rowTop -= SWATCH + ROW_GAP
      }
      // Final V2: the record's center color
      if (showCenters && centers) {
        heading('Center')
        rowXs(centers.length, SWATCH).forEach((x, i) => {
          chips.push(quadMesh(`Center${i}`, x, x + SWATCH, rowTop - SWATCH, rowTop, CHIP_Z, `Center${i}_${i === look.center ? 'on' : 'off'}`))
          if (i !== look.center) onTap(`Center${i}`, s, lookOf(look.mat, look.frame ?? curF, i))
        })
      }
      states.push(`
        def Xform "S${s}_L${l}"
        {${artMeshes(sizes[s].widthIn, sizes[s].heightIn, look.material, `Print_c${look.center}`, `Edge_${l}`, look.frameless)}
${chips.join('\n')}
        }`)
    }
  }

  // Every combination but the current one starts hidden
  if (hidden.length) {
    behaviors.unshift(`
            def Preliminary_Behavior "HideOnStart"
            {
                rel triggers = [<${behaviorsPath}/HideOnStart/Trigger>]
                rel actions = [<${behaviorsPath}/HideOnStart/Hide>]
                uniform bool exclusive = 0

                def Preliminary_Trigger "Trigger"
                {
                    token info:id = "SceneTransition"
                    token type = "enter"
                }
${visibility('Hide', 'hide', hidden)}
            }`)
  }

  // Front out of +Y instead of +Z: turn -90° about X (USD matrices are row-vector)
  const turn = facing === 'y'
    ? `
            matrix4d xformOp:transform = ((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))
            uniform token[] xformOpOrder = ["xformOp:transform"]`
    : ''

  const usda = `#usda 1.0
(
    customLayerData = {
        string creator = "Tenengroup View in Room"
    }
    defaultPrim = "Root"
    metersPerUnit = 1
    upAxis = "Y"
)

def Xform "Root"
{
    def Scope "Scenes" (
        kind = "sceneLibrary"
    )
    {
        def Xform "Scene" (
            prepend apiSchemas = ["Preliminary_AnchoringAPI"]
            customData = {
                bool preliminary_collidesWithEnvironment = 0
                string sceneName = "Scene"
            }
            sceneName = "Scene"
        )
        {
            token preliminary:anchoring:type = "plane"
            token preliminary:planeAnchoring:alignment = "vertical"

            def Xform "WallArt"
            {${turn}
${states.join('\n')}
            }

            def Scope "Behaviors"
            {${behaviors.join('\n')}
            }
        }
    }

    def Scope "Materials"
    {${materials.join('\n')}
    }
}
`

  return zipUsdz([{ name: 'scene.usda', data: enc.encode(usda) }, ...textures])
}

// ── A stored (uncompressed) zip, each file's data aligned to 64 bytes, as USDZ requires ──

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[i] = c >>> 0
  }
  return t
})()

function crc32(data: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function zipUsdz(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0

  for (const f of files) {
    const name = enc.encode(f.name)
    const crc = crc32(f.data)
    // Pad the extra field so the data starts on a 64-byte boundary (an extra field is at least 4 bytes)
    let pad = (64 - ((offset + 30 + name.length) % 64)) % 64
    if (pad > 0 && pad < 4) pad += 64

    const local = new Uint8Array(30 + name.length + pad)
    const lv = new DataView(local.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(12, 0x21, true) // date: 1980-01-01
    lv.setUint32(14, crc, true)
    lv.setUint32(18, f.data.length, true)
    lv.setUint32(22, f.data.length, true)
    lv.setUint16(26, name.length, true)
    lv.setUint16(28, pad, true)
    local.set(name, 30)
    if (pad > 0) {
      lv.setUint16(30 + name.length, 0x1986, true) // padding block id
      lv.setUint16(32 + name.length, pad - 4, true)
    }

    const cd = new Uint8Array(46 + name.length)
    const cv = new DataView(cd.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(14, 0x21, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, f.data.length, true)
    cv.setUint32(24, f.data.length, true)
    cv.setUint16(28, name.length, true)
    cv.setUint32(42, offset, true)
    cd.set(name, 46)

    parts.push(local, f.data)
    central.push(cd)
    offset += local.length + f.data.length
  }

  const cdSize = central.reduce((s, c) => s + c.length, 0)
  const end = new Uint8Array(22)
  const ev = new DataView(end.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, files.length, true)
  ev.setUint16(10, files.length, true)
  ev.setUint32(12, cdSize, true)
  ev.setUint32(16, offset, true)

  const out = new Uint8Array(offset + cdSize + end.length)
  let at = 0
  for (const p of [...parts, ...central, end]) { out.set(p, at); at += p.length }
  return out
}
