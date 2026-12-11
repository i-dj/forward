import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { COOKIE, isId, itemOf, publicIp, readKnown } from '../../../lib/core.ts'
import { appOf } from '../../../lib/apps.ts'
import { find } from '../../../lib/store.ts'
import { langOf, words } from '../../../lib/words.ts'
import { Confirm } from '../../confirm.tsx'
import { Help } from '../../parts.tsx'

/** 专属链接不能直接跳的时候：不在线，或者第一次从外网打开要确认 */
export default async function One({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isId(id)) notFound()
  const h = await headers()
  const { id: app, noun, site } = appOf(h)
  const voice = { lang: langOf(h.get('accept-language')), noun, site }
  const w = words(voice)
  const known = readKnown((await cookies()).get(COOKIE)?.value).find((k) => k.id === id) ?? { id, host: '' }
  let nas
  try {
    nas = (await find(app, [id]))[0]
  } catch (e) {
    console.error(e)
    return <Help title={w.error} lines={w.errorHelp} retry={w.retry} />
  }
  if (!nas) return <Help title={w.offline} lines={w.offlineHelp} retry={w.retry} />
  const item = itemOf(nas, publicIp(h), known)
  if (item && !item.confirm) redirect(item.url)
  return item ? <Confirm item={item} voice={voice} /> : <Help title={w.noOut} lines={w.noOutHelp} retry={w.retry} />
}
