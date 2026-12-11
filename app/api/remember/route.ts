import { cookies } from 'next/headers'
import { COOKIE, isId, outUrl, readKnown, remember } from '../../../lib/core.ts'

export async function POST(req: Request) {
  // 只有自己的页面能用
  if ((req.headers.get('sec-fetch-site') ?? 'same-origin') !== 'same-origin') return new Response(null, { status: 403 })
  const b = await req.json().catch(() => null)
  if (!isId(b?.id)) return new Response(null, { status: 400 })
  const host = b.host && outUrl('https://' + b.host) ? new URL('https://' + b.host).host : ''
  const jar = await cookies()
  jar.set(COOKIE, JSON.stringify(remember(readKnown(jar.get(COOKIE)?.value), b.id, host)), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 400 * 86400,
    path: '/',
  })
  return new Response(null, { status: 204 })
}
