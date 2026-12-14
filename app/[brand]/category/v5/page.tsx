import CategoryPageClientV5 from '../CategoryPageClientV5'

type PageProps = {
  params: Promise<{ brand: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function CategoryPageV5({ params, searchParams }: PageProps) {
  await params
  await searchParams
  return <CategoryPageClientV5 />
}
