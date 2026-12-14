'use client'

// /category/v5 — V1 with only Filters and the 1 / 2 column grid toggle:
// no Product / Model view button and no images-only third feed.
// /category/compare frames this page with options turned back on.
import { PlpVariantPage, type PlpV5Options } from './PlpVariantPage'

export default function CategoryPageClientV5({ options }: { options: PlpV5Options }) {
  return <PlpVariantPage variant="v5" v5={options} />
}
