'use client'

import type { Item } from '../lib/core.ts'
import { words, type Voice } from '../lib/words.ts'

/** 第一次从外网打开，或者外网域名换了：点一下确认，以后就直接跳 */
export function Confirm({ item, voice, others = false }: { item: Item; voice: Voice; others?: boolean }) {
  const w = words(voice)
  const go = async () => {
    const body = JSON.stringify({ id: item.id, host: item.host })
    await fetch('/api/remember', { method: 'POST', headers: { 'content-type': 'application/json' }, body }).catch(() => null)
    location.assign(item.url)
  }
  return (
    <main>
      <h1>{w.open(item.name)}</h1>
      <p className="sub">{item.host}</p>
      <p className="sub">{w.leave}</p>
      <button className="btn" onClick={go}>
        {w.go}
      </button>
      {others && (
        <a className="more" href="/?all">
          {w.others}
        </a>
      )}
    </main>
  )
}
