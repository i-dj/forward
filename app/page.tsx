import { cookies, headers } from 'next/headers'
import { choose, COOKIE, publicIp, readKnown } from '../lib/core.ts'
import { appOf } from '../lib/apps.ts'
import { find, nearby } from '../lib/store.ts'
import { langOf, words } from '../lib/words.ts'
import { Jump } from './jump.tsx'
import { Help, List } from './parts.tsx'

export default async function Home({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const h = await headers()
  const { id: app, noun, site } = appOf(h)
  const voice = { lang: langOf(h.get('accept-language')), noun, site }
  const w = words(voice)
  const pub = publicIp(h)
  const known = readKnown((await cookies()).get(COOKIE)?.value)
  const all = (await searchParams).all !== undefined
  let found
  try {
    const [mine, near] = await Promise.all([find(app, known.map((k) => k.id)), nearby(app, pub)])
    found = { mine, near }
  } catch (e) {
    console.error(e)
    return <Help title={w.error} lines={w.errorHelp} retry={w.retry} />
  }
  const { items, auto } = choose(known, found.mine, found.near, pub, all)
  if (auto) return <Jump item={auto} voice={voice} others={items.length > 1} />
  if (items.length) return <List items={items} w={w} />
  if (found.mine.length) return <Help title={w.noOut} lines={w.noOutHelp} retry={w.retry} />
  return <Help title={w.none} lines={w.noneHelp} retry={w.retry} />
}
