import type { Metadata } from 'next'
import { ShippingOptionsShowcase } from './ShippingOptionsShowcase'

export const metadata: Metadata = { title: 'Shipping Options — All brands' }

export default function ShippingOptionsShowcasePage() {
  return <ShippingOptionsShowcase />
}
