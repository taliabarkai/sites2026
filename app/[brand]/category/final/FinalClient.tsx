'use client'

// The final category bar, one frame per state, left to right as features are
// added. Each frame is /category/v5 with its options; nothing slides sideways:
//   · Filters + 1 / 2 grid → the grid toggle sits on the right
//   · + third grid         → the 1 / 2 / 3 toggle stays on the right
//   · + Product / Model    → the toggles pack left, next to Filters, and
//                            "Filters" drops its word so the row still fits
//   · + both               → every control on, Filters icon only
import CompareClient, { type FrameWidth, type Scenario } from '../compare/CompareClient'

const FINAL: Scenario[] = [
  {
    title: 'Final screens',
    note: 'From the live layout to the new bar as each feature is added. Every row fits the screen without sliding.',
    frames: [
      {
        group: 'Current',
        label: 'Filters with 2-column display grid',
        note: 'Full-width Filters, then the count and grid toggle on their own row.',
        query: 'layout=current',
        current: true,
      },
      {
        group: 'New',
        label: 'Filters with 2-column display grid',
        note: 'Count beside the title. Filters on the left, the 1 / 2 grid on the right.',
        query: 'label=1',
      },
      {
        group: 'New',
        label: 'Filters with 3 display grid types',
        note: 'The 1 / 2 / 3 grid toggle stays on the right.',
        query: 'feed3=1&label=1',
      },
      {
        group: 'New',
        label: 'Filters with image view and 2-column display grid',
        note: 'Controls move left next to Filters, which shows its icon only.',
        query: 'view=1',
      },
      {
        group: 'New',
        label: 'Filters with image view and 3 display grid types',
        note: 'Every control on: Filters icon, view button, 1 / 2 / 3 grid.',
        query: 'feed3=1&view=1',
      },
    ],
  },
]

export default function FinalClient({ initialWidth }: { initialWidth: FrameWidth }) {
  return (
    <CompareClient
      initialWidth={initialWidth}
      scenarios={FINAL}
      title="Category bar: final screens"
      lede="Every frame is the real page at the screen width you pick. Tap the controls inside a frame to try them."
      route="final"
      noSlider
    />
  )
}
