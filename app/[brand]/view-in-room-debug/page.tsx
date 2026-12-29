/**
 * Temporary: View in Room on iPhone, the file alone. Each link opens a saved
 * iPhone file (USDZ) in AR Quick Look, the way the product page does, minus the
 * page's own build. If a file opens here but not from its product page, the file
 * is fine and the hand-off is at fault; if it doesn't open here, the file is.
 */
const FILES = [
  { href: '/debug/view-in-room/all-of-us-here.usdz', label: 'All of Us Here (product 5) — size only' },
  { href: '/debug/view-in-room/music-memories.usdz', label: 'Music Memories (product 1) — for comparison' },
]

export default function ViewInRoomDebugPage() {
  return (
    <main className="flex flex-col gap-6 px-4 py-8 md:px-8" style={{ color: 'var(--colors-text)' }}>
      <h1
        style={{
          margin: 0,
          fontFamily:    'var(--typography-rules-headline4-font-family)',
          fontSize:      'var(--typography-rules-headline4-font-size)',
          lineHeight:    'var(--typography-rules-headline4-line-height)',
          fontWeight:    'var(--typography-rules-headline4-font-weight, normal)',
          letterSpacing: 'var(--typography-rules-headline4-letter-spacing, normal)',
          textTransform: 'var(--typography-rules-headline4-text-transform, none)' as React.CSSProperties['textTransform'],
        }}
      >
        View in Room · iPhone file test
      </h1>
      {FILES.map((f) => (
        // rel="ar" with an image inside: Safari opens the file in AR Quick Look
        <a key={f.href} rel="ar" href={f.href} className="flex flex-col gap-2" style={{ color: 'var(--colors-text)' }}>
          <img src="/images/lal/view-in-room/all-of-us-here.jpg" alt="" style={{ width: 'calc(var(--spacing-xxxl) * 2)', height: 'auto' }} />
          <span
            style={{
              fontFamily:     'var(--typography-rules-text2-font-family)',
              fontSize:       'var(--typography-rules-text2-font-size)',
              lineHeight:     'var(--typography-rules-text2-line-height)',
              fontWeight:     'var(--typography-rules-text2-font-weight, normal)',
              letterSpacing:  'var(--typography-rules-text2-letter-spacing, normal)',
              textDecoration: 'underline',
            }}
          >
            {f.label}
          </span>
        </a>
      ))}
    </main>
  )
}
