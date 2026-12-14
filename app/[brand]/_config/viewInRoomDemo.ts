/**
 * View in Room demo (Music Memories, LAL): which version the button opens —
 * V1, the camera with the floor line, or V2, the phone's own AR
 * (Google model-viewer). Chosen in the header's demo chips (`?ar=v2`).
 * Final V2 (`?ar=v3`) is Final plus the record's center color as a choice in AR.
 */
export const MUSIC_MEMORIES_PRODUCT_IDS = new Set([1, 16, 17, 19])

export type ArVersion = 'v1' | 'v2' | 'v3'
export const AR_VERSION_PARAM = 'ar'
/** `name` is what the demo chips show; V2 is the Final version (the URL keeps `?ar=v2`). */
export const AR_VERSIONS: { value: ArVersion; name: string; label: string }[] = [
  { value: 'v1', name: 'V1',    label: 'V1 – Camera + floor line' },
  { value: 'v2', name: 'Final', label: "Final – Phone's own AR" },
  { value: 'v3', name: 'Final V2', label: 'Final V2 – plus center color in AR' },
]

export const readArVersion = (params: { get: (key: string) => string | null }): ArVersion => {
  const v = params.get(AR_VERSION_PARAM)
  return v === 'v2' || v === 'v3' ? v : 'v1'
}

/** Final and Final V2: the phone's own AR */
export const isPhoneAr = (v: ArVersion) => v !== 'v1'
