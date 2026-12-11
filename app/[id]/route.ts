import { cookies } from 'next/headers'
import { appOf } from '../../lib/apps.ts'
import { COOKIE, COOKIE_OPTIONS, isId, itemOf, publicIp, readKnown, remember } from '../../lib/core.ts'
import { find } from '../../lib/store.ts'

const to = (url: string) => new Response(null, { status: 307, headers: { location: url, 'cache-control': 'no-store' } })

/** 专属链接：让浏览器记住这台，然后直接跳过去 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // 图标之类的请求不能跟着跳到内网去
  if (!isId(id)) return req.headers.get('sec-fetch-dest') === 'document' ? to('/') : new Response(null, { status: 404 })
  const jar = await cookies()
  const known = readKnown(jar.get(COOKIE)?.value)
  const nas = await find(appOf(req.headers).id, [id]).catch(() => [])
  const item = nas[0] && itemOf(nas[0], publicIp(req.headers), known.find((k) => k.id === id) ?? { id, host: '' })
  if (!item || item.confirm) return to('/open/' + id)
  jar.set(COOKIE, JSON.stringify(remember(known, id, '')), COOKIE_OPTIONS)
  return to(item.url)
}
