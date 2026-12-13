import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { choose, COOKIE, publicIp, readKnown } from '../lib/core.ts'
import { appOf } from '../lib/apps.ts'
import { nearby, seen } from '../lib/store.ts'
import { langOf, words } from '../lib/words.ts'
import { Confirm } from './confirm.tsx'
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
    const [all, near] = await Promise.all([
      seen(
        app,
        known.map((k) => k.id),
      ),
      nearby(app, pub),
    ])
    found = {
      mine: all.filter((x) => x.on),
      near,
      gone: all.filter((x) => !x.on),
    }
  } catch (e) {
    console.error(e)
    return <Help title={w.error} lines={w.errorHelp} retry={w.retry} />
  }
  const { items, auto } = choose(known, found.mine, found.near, pub, all, found.gone)
  // 不用选、也不用确认的，直接跳
  if (auto && !auto.confirm) redirect(auto.url)
  if (auto) return <Confirm item={auto} voice={voice} others={items.length > 1} />
  if (items.some((x) => !x.off)) return <List items={items} w={w} />
  if (found.mine.length) return <Help title={w.noOut} lines={w.noOutHelp} retry={w.retry} />
  return <Help title={w.none} lines={w.noneHelp} retry={w.retry} />
}
