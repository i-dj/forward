import { appOf } from '../../../lib/apps.ts'
import { cleanName, idOf, isSecret, lanUrl, outUrl, publicIp } from '../../../lib/core.ts'
import { drop, EVERY, save } from '../../../lib/store.ts'

/** NAS 等程序向自己的域名定时上报。next 是多少秒后再来，以后要改间隔不用升级它们 */
export async function POST(req: Request) {
  const text = await req.text()
  let b
  try {
    b = text.length < 2000 ? JSON.parse(text) : null
  } catch {}
  if (!isSecret(b?.secret)) return Response.json({ error: 'bad request' }, { status: 400 })
  const id = idOf(b.secret)
  const app = appOf(req.headers)
  try {
    if (b.off) await drop(app.id, id, publicIp(req.headers))
    else await save(app.id, { id, name: cleanName(b.name, app.name), lan: lanUrl(b.lan), out: outUrl(b.out), pub: publicIp(req.headers) })
  } catch (e) {
    console.error(e)
    return Response.json({ error: 'unavailable' }, { status: 503 })
  }
  return Response.json({ next: EVERY })
}
