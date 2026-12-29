'use client'

import { useEffect, useState } from 'react'

/**
 * Temporary: View in Room on iPhone, the hand-off alone. Each link opens the saved
 * All of Us Here iPhone file in AR Quick Look a different way — from the site or from
 * the browser's memory (as the product page does), with or without Apple's banner
 * settings (as the product page adds). The one that fails names the cause.
 */
const FILE = '/debug/view-in-room/all-of-us-here.usdz'
const MM_FILE = '/debug/view-in-room/music-memories.usdz'
// The product page's banner settings, word for word
const banner = (title: string) => new URLSearchParams({
  callToAction: 'Edit design',
  checkoutTitle: title,
  checkoutSubtitle: 'Tap a size or frame under the art',
  allowsContentScaling: '0',
}).toString().replace(/\+/g, '%20')

const text: React.CSSProperties = {
  fontFamily:     'var(--typography-rules-text2-font-family)',
  fontSize:       'var(--typography-rules-text2-font-size)',
  lineHeight:     'var(--typography-rules-text2-line-height)',
  fontWeight:     'var(--typography-rules-text2-font-weight, normal)',
  letterSpacing:  'var(--typography-rules-text2-letter-spacing, normal)',
  textDecoration: 'underline',
}

export default function ViewInRoomDebugPage() {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  // The file again, in the browser's memory — as the product page makes it
  useEffect(() => {
    let url: string | null = null
    fetch(FILE).then((r) => r.arrayBuffer()).then((buf) => {
      url = URL.createObjectURL(new Blob([buf], { type: 'model/vnd.usdz+zip' }))
      setBlobUrl(url)
    }).catch(() => {})
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [])

  const links = [
    { n: 'A', label: 'From the site, no banner', href: FILE },
    { n: 'B', label: 'From the site, with the banner', href: `${FILE}#${banner('All of Us Here - Custom Portrait Canvas')}` },
    { n: 'C', label: 'From memory, no banner', href: blobUrl },
    { n: 'D', label: 'From memory, with the banner (what the product page does)', href: blobUrl && `${blobUrl}#${banner('All of Us Here - Custom Portrait Canvas')}` },
    { n: 'E', label: 'Music Memories file, with its banner (for comparison)', href: `${MM_FILE}#${banner('Music Memories Custom Canvas')}` },
  ]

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
        View in Room · iPhone test
      </h1>
      {links.map((l) => l.href ? (
        // rel="ar" with an image inside: Safari opens the file in AR Quick Look
        <a key={l.n} rel="ar" href={l.href} className="flex items-center gap-3" style={{ color: 'var(--colors-text)' }}>
          <img src="/images/lal/view-in-room/all-of-us-here.jpg" alt="" style={{ width: 'var(--spacing-xxxl)', height: 'auto' }} />
          <span style={text}>{l.n}. {l.label}</span>
        </a>
      ) : (
        <span key={l.n} style={{ ...text, textDecoration: 'none', color: 'var(--colors-text-secondary)' }}>{l.n}. Getting ready…</span>
      ))}
    </main>
  )
}
