import CustomerFeedbackClient from '../CustomerFeedbackClient'
import { parseSuccessVersion } from '../successVersion'

type PageProps = {
  params: Promise<{ brand: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Shareable link straight to the feedback form's error state — as if the
 * shopper pressed Submit without filling anything in.
 */
export default async function CustomerFeedbackErrorPage({ params, searchParams }: PageProps) {
  await params
  const { v } = await searchParams
  return <CustomerFeedbackClient initialShowErrors initialVersion={parseSuccessVersion(v)} />
}
