'use client'

import { useEffect, useState } from 'react'
import type { Item } from '../lib/core.ts'
import { words, type Voice } from '../lib/words.ts'

const save = (id: string, host: string) => fetch('/api/remember', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, host }) }).catch(() => null)

/** 打开一台。keep 表示要记住它 */
export function Jump({ item, voice, keep = false, others = false }: { item: Item; voice: Voice; keep?: boolean; others?: boolean }) {
  const w = words(voice)
  const [state, setState] = useState<'going' | 'confirm' | 'stuck'>(item.confirm ? 'confirm' : 'going')

  useEffect(() => {
    if (item.confirm) return
    if (keep && item.id) void save(item.id, '')
    // 打不开时按后退回来的，停在这里，不然又跳走了
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const stuck = () => setState('stuck')
    const back = (e: PageTransitionEvent) => e.persisted && stuck()
    addEventListener('pageshow', back)
    const returned = nav?.type === 'back_forward'
    if (!returned) location.assign(item.url)
    // 内网地址连不上时浏览器会一直等，给出提示
    const timer = setTimeout(stuck, returned ? 0 : 5000)
    return () => {
      clearTimeout(timer)
      removeEventListener('pageshow', back)
    }
  }, [item, keep])

  const confirmed = async () => {
    if (item.id) await save(item.id, item.host)
    location.assign(item.url)
  }

  return (
    <main>
      <h1>{state === 'going' ? w.opening(item.name) : w.open(item.name)}</h1>
      <p className="sub">{item.host}</p>
      {state === 'going' && <div className="bar" />}
      {state === 'confirm' && (
        <>
          <p className="sub">{w.leave}</p>
          <button className="btn" onClick={confirmed}>
            {w.go}
          </button>
        </>
      )}
      {state === 'stuck' && (
        <>
          {item.kind === 'lan' && <p className="sub warn">{w.stuck}</p>}
          <a className="btn" href={item.url}>
            {w.go}
          </a>
        </>
      )}
      {others && state !== 'going' && (
        <a className="more" href="/?all">
          {w.others}
        </a>
      )}
    </main>
  )
}
