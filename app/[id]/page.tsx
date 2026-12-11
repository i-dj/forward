import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, isId, itemOf, publicIp, readKnown } from '../../lib/core.ts'
import { appOf } from '../../lib/apps.ts'
import { find } from '../../lib/store.ts'
import { langOf, words } from '../../lib/words.ts'
import { Jump } from '../jump.tsx'
import { Help } from '../parts.tsx'

/** 一台 NAS 的专属链接：打开后浏览器就记住它 */
export default async function One({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isId(id)) redirect('/')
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
  return item ? <Jump item={item} voice={voice} keep /> : <Help title={w.noOut} lines={w.noOutHelp} retry={w.retry} />
}
