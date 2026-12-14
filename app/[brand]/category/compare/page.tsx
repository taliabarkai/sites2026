import CompareClient from './CompareClient'

type PageProps = {
  params: Promise<{ brand: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

// /category/compare — the live PLP bar next to the new one, at 375 or 390px
// (?w=390), one row per scenario as features are added.
export default async function CategoryComparePage({ params, searchParams }: PageProps) {
  await params
  const { w } = await searchParams
  return <CompareClient initialWidth={w === '390' ? 390 : 375} />
}
