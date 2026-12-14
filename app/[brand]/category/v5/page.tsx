import CategoryPageClientV5 from '../CategoryPageClientV5'

type PageProps = {
  params: Promise<{ brand: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

// Options for /category/compare: ?feed3=1 ?view=1|seg ?label=1 ?stack=1 ?layout=current
export default async function CategoryPageV5({ params, searchParams }: PageProps) {
  await params
  const q = await searchParams
  return (
    <CategoryPageClientV5
      options={{
        thirdFeed:     q.feed3 === '1',
        viewToggle:    q.view === '1' || q.view === 'seg',
        viewStyle:     q.view === 'seg' ? 'segment' : 'button',
        filterLabel:   q.label === '1',
        stacked:       q.stack === '1',
        currentLayout: q.layout === 'current',
      }}
    />
  )
}
