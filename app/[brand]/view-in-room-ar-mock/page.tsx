'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArControls } from '../_components/ViewInRoom'
import v2Styles from '../_components/ViewInRoom/ViewInRoomV2.module.css'
import { SIZE_W, SIZE_H, SWATCH, CHIP_GAP, ROW_GAP, BELOW_ART, LABEL_W, LABEL_H, LABEL_GAP, ROW_LABELS, sizeChipTexture, swatchTexture, rowLabelTexture } from '../_components/ViewInRoom/buildWallArtUsdz'
import { SIZE_OPTIONS, FRAME_COLORS, FRAME_TYPES, CENTER_COLORS } from '../product/MusicMemoriesCustomizer'
import styles from './view-in-room-ar-mock.module.css'

/**
 * Design mockup: View in Room (Final) while AR is on, for review on a desktop browser
 * (AR itself only runs on a phone). Both phones, drawn from the real code:
 * - iPhone: the chips hung on the wall under the canvas — the same textures and the
 *   same layout (sizes and gaps in meters) as the AR file, buildWallArtUsdz.
 * - Android: the controls over the camera — the real ArControls with its styles.
 * Tap the chips to switch, as in AR. Final V2 adds the record's center color.
 * Opens on `?version=final-v2` and `?phone=iphone|android` (both by default).
 */

// Wall meters → screen pixels: about how the wall looks from a couple of steps away
const PX_PER_M = 400
const IN = 0.0254
const px = (m: number) => m * PX_PER_M

const SIZES = SIZE_OPTIONS.map((s) => ({ value: s.value, label: s.value.replace('x', '×') + '"' }))
const sizeIn = (v: string) => {
  const [w, h] = v.split('x').map(Number)
  return { w, h }
}

type Textures = Record<string, string>

// useSearchParams needs a Suspense boundary on a page
export default function ViewInRoomArMockPage() {
  return <Suspense><ArMock /></Suspense>
}

function ArMock() {
  const [size, setSize] = useState('12x16')
  const [material, setMaterial] = useState<string>('canvas')
  const [frameColor, setFrameColor] = useState('black')
  const [textures, setTextures] = useState<Textures>({})
  const params = useSearchParams()
  const [phone, setPhone] = useState<'both' | 'iphone' | 'android'>(() => {
    const p = params.get('phone')
    return p === 'iphone' || p === 'android' ? p : 'both'
  })
  const [version, setVersion] = useState<'final' | 'final-v2'>(() => (params.get('version') === 'final-v2' ? 'final-v2' : 'final'))
  const [centerColor, setCenterColor] = useState('orange')
  const withCenter = version === 'final-v2'

  // The iPhone chips: the same textures the AR file holds, made once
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
      for (const on of [false, true]) {
        await Promise.all([
          ...FRAME_TYPES.map((m, i) => add(`Mat${i}_${on}`, sizeChipTexture(m.label, on))),
          ...SIZES.map((s, i) => add(`Size${i}_${on}`, sizeChipTexture(s.label, on))),
          ...FRAME_COLORS.map((c, i) => add(`Frame${i}_${on}`, swatchTexture(c.hex, on))),
          ...CENTER_COLORS.map((c, i) => add(`Center${i}_${on}`, swatchTexture(c.hex, on))),
        ])
      }
      setTextures(out)
    }
    make()
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const { w, h } = sizeIn(size)
  const isCanvas = material === 'canvas'
  const edge = isCanvas
    ? FRAME_COLORS.find((c) => c.value === frameColor)?.hex
    : FRAME_TYPES.find((m) => m.value === material)?.edge

  const art = (
    <div className={styles.art} style={{ width: px(w * IN), height: px(h * IN), borderColor: edge }}>
      <span className={styles.artCenter} style={{ background: CENTER_COLORS.find((c) => c.value === centerColor)?.hex }} />
      <span className={styles.artLabel}>Your canvas</span>
    </div>
  )

  // A centered row of chips, as rowXs lays them out on the wall
  const row = (kind: keyof typeof ROW_LABELS, items: { value: string; label: string }[], current: string, onPick: (v: string) => void) => {
    const swatch = kind === 'Frame' || kind === 'Center'
    const width = swatch ? SWATCH : SIZE_W
    const height = swatch ? SWATCH : SIZE_H
    const label = textures[`Label${kind}`]
    return (
      <div className={styles.wallGroup} style={{ gap: px(LABEL_GAP) }}>
      <div style={{ width: px(LABEL_W), height: px(LABEL_H) }}>{label && <img src={label} alt={ROW_LABELS[kind]} className={styles.wallChipImg} />}</div>
      <div className={styles.wallRow} style={{ gap: px(CHIP_GAP) }}>
        {items.map((it, i) => {
          const on = it.value === current
          const src = textures[`${kind}${i}_${on}`]
          return (
            <button key={it.value} type="button" aria-label={it.label} aria-pressed={on} className={styles.wallChip}
              style={{ width: px(width), height: px(height) }} onClick={() => onPick(it.value)}>
              {src && <img src={src} alt="" className={styles.wallChipImg} />}
            </button>
          )
        })}
      </div>
      </div>
    )
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>View in Room · In AR</h1>
      <p className={styles.note}>
        The selections while AR is on, from the real code: change the sizes and gaps there and reload.
        Tap the chips to switch.
      </p>
      <div className={styles.controls}>
        {(['both', 'iphone', 'android'] as const).map((p) => (
          <button key={p} type="button" aria-pressed={p === phone} className={styles.chip} onClick={() => setPhone(p)}>
            {p === 'both' ? 'Both' : p === 'iphone' ? 'iPhone' : 'Android'}
          </button>
        ))}
      </div>
      <div className={styles.controls}>
        {(['final', 'final-v2'] as const).map((v) => (
          <button key={v} type="button" aria-pressed={v === version} className={styles.chip} onClick={() => setVersion(v)}>
            {v === 'final' ? 'Final' : 'Final V2 · center color'}
          </button>
        ))}
      </div>
      <div className={styles.phones}>
        <section className={styles.column} hidden={phone === 'android'}>
          <h2 className={styles.phoneTitle}>iPhone · chips on the wall</h2>
          <div className={`${styles.phone} ${styles.wall}`}>
            <div className={styles.wallStack} style={{ gap: px(ROW_GAP) }}>
              <div style={{ marginBottom: px(BELOW_ART - ROW_GAP) }}>{art}</div>
              {row('Mat', FRAME_TYPES, material, setMaterial)}
              {row('Size', SIZES, size, setSize)}
              {isCanvas && row('Frame', FRAME_COLORS, frameColor, setFrameColor)}
              {withCenter && row('Center', [...CENTER_COLORS], centerColor, setCenterColor)}
            </div>
          </div>
        </section>
        <section className={styles.column} hidden={phone === 'iphone'}>
          <h2 className={styles.phoneTitle}>Android · controls over the camera</h2>
          <div className={`${styles.phone} ${styles.camera}`}>
            <div className={styles.cameraArt}>{art}</div>
            <div className={v2Styles.viewer} {...{ 'ar-status': 'session-started' }}>
              <ArControls
                materials={FRAME_TYPES.map((m) => ({ value: m.value, label: m.label, edgeHex: m.edge }))}
                material={material} onMaterial={setMaterial}
                sizes={SIZES} size={size} onSize={setSize}
                frameColors={isCanvas ? FRAME_COLORS : null} frameColor={frameColor} onFrameColor={setFrameColor}
                centerColors={withCenter ? [...CENTER_COLORS] : null} centerColor={centerColor} onCenterColor={setCenterColor}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
