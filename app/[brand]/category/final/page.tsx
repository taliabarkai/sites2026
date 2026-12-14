import FinalClient from './FinalClient'

type PageProps = {
  params: Promise<{ brand: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

// /category/final — the final category bar screens side by side, at 375 or
// 390px (?w=390). Built on the /category/compare frames.
export default async function CategoryFinalPage({ params, searchParams }: PageProps) {
  await params
  const { w } = await searchParams
  return <FinalClient initialWidth={w === '390' ? 390 : 375} />
}
