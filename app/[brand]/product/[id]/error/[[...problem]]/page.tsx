import ProductDetailPageClient from '../../../ProductDetailPageClient'
import type { ArProblem } from '../../../../_components/ViewInRoom'

type PageProps = {
  params: Promise<{ brand: string; id: string; problem?: string[] }>
}

const PROBLEMS: ArProblem[] = ['no-ar', 'in-app', 'camera', 'load', 'no-wall']

/**
 * View in Room's error messages, for review (/[brand]/view-in-room-scenarios):
 * the product page as usual, but View in Room shows the message instead of opening.
 * `/product/5/error/camera` → "Allow camera access"; `/product/5/error` alone → "didn't load".
 */
export default async function ProductArErrorPage({ params }: PageProps) {
  const { id, problem } = await params
  const p = problem?.[0] as ArProblem | undefined
  return <ProductDetailPageClient productId={Number(id)} arProblem={p && PROBLEMS.includes(p) ? p : 'load'} />
}
