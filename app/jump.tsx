'use client'

import { useEffect, useState } from 'react'
import type { Item } from '../lib/core.ts'
import { words, type Voice } from '../lib/words.ts'

const save = (id: string, host: string) => fetch('/api/remember', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, host }) }).catch(() => null)

/** 打开一台 NAS。keep 表示要记住它；刚自动跳过一次又回来的，不再自动跳 */
export function Jump({ item, voice, keep = false, others = false }: { item: Item; voice: Voice; keep?: boolean; others?: boolean }) {
  const w = words(voice)
  const [state, setState] = useState<'going' | 'confirm' | 'stuck'>(item.confirm ? 'confirm' : 'going')

  useEffect(() => {
    if (item.confirm) return
    const key = 'jumped:' + item.url
    const run = { on: true }
    const go = async () => {
      let again = false
      try {
        again = Date.now() - Number(sessionStorage.getItem(key)) < 600_000
      } catch {}
      if (keep && item.id) await save(item.id, '')
      if (!run.on) return
      if (again) return setState('stuck')
      await new Promise((r) => setTimeout(r, 500))
      if (!run.on) return
      try {
        sessionStorage.setItem(key, String(Date.now()))
      } catch {}
      location.assign(item.url)
      // 内网地址连不上时浏览器会一直等，给出提示
      setTimeout(() => run.on && setState('stuck'), 5000)
    }
    void go()
    const back = (e: PageTransitionEvent) => e.persisted && setState('stuck')
    addEventListener('pageshow', back)
    return () => {
      run.on = false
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
