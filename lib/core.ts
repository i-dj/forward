import { createHash } from 'node:crypto'

/** 一台 NAS 上报的内容 */
export type Nas = {
  id: string
  name: string
  lan: string
  out: string
  pub: string
}
/** 浏览器记住的一台：特征码，和确认过的外网域名 */
export type Known = { id: string; host: string }
/** 页面上的一台；id 只有浏览器已经知道时才给 */
export type Item = {
  tag: string
  name: string
  url: string
  host: string
  kind: 'lan' | 'out'
  confirm: boolean
  id?: string
  off?: boolean
}

const sha = (s: string) => createHash('sha256').update(s).digest()

/** 特征码由 NAS 的密钥算出来，别人知道特征码也不能冒充它上报。和 NAS 里的算法一样，不能改 */
export const idOf = (secret: string) =>
  sha('yesnas-id:' + secret)
    .toString('hex')
    .slice(0, 32)
/** 短的编号可以给陌生人看，反推不出特征码 */
export const tagOf = (id: string) =>
  sha('yesnas-tag:' + id)
    .toString('hex')
    .slice(0, 8)

export const isId = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s)
export const isSecret = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s)

function parse(s: unknown) {
  try {
    const u = new URL(String(s))
    return u.username || u.password ? null : u
  } catch {
    return null
  }
}

/** 只接受内网 IPv4，别的返回空：不能借这里跳到钓鱼网站 */
export function lanUrl(s: unknown) {
  const u = parse(s)
  if (!u || !/^https?:$/.test(u.protocol) || !/^(10\.\d+\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d+\.\d+$/.test(u.hostname)) return ''
  return u.origin
}

/** 外网地址：https 加域名 */
export function outUrl(s: unknown) {
  const u = parse(s)
  if (!u || u.protocol !== 'https:' || u.hostname.length > 200 || !/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(u.hostname)) return ''
  return u.origin
}

/** 设备名：去掉控制字符和会打乱文字方向的字符 */
export const cleanName = (s: unknown, none: string) =>
  (typeof s === 'string' ? s : '')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
    .trim()
    .slice(0, 32) || none

/** 访客的公网地址。x-real-ip 由 Vercel 填写，访客改不了；IPv6 按一家一个 /64 算 */
export function publicIp(h: Headers) {
  const ip = (h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? '127.0.0.1').trim().replace(/^::ffff:(?=\d+\.)/, '')
  if (!ip.includes(':')) return ip
  const [a, b = ''] = ip.split('::')
  const x = a.split(':').filter(Boolean)
  const y = b.split(':').filter(Boolean)
  const all = ip.includes('::') ? [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y] : x
  return (
    all
      .slice(0, 4)
      .map((p) => parseInt(p, 16).toString(16))
      .join(':') + '::'
  )
}

/** 这台现在该怎么打开；打不开返回 null */
export function itemOf(n: Nas, pub: string, known?: Known): Item | null {
  const lan = n.pub === pub && !!n.lan
  const to = lan ? n.lan : known ? n.out : ''
  if (!to) return null
  const host = new URL(to).host
  return {
    tag: tagOf(n.id),
    name: n.name,
    host,
    kind: lan ? 'lan' : 'out',
    // 没记住过的带上编号，NAS 登录后会回来让浏览器记住
    url: known ? to + '/' : `${to}/?my=${tagOf(n.id)}`,
    // 外网域名第一次去、或者换了，要点一下确认
    confirm: !lan && known?.host !== host,
    ...(known && { id: n.id }),
  }
}

/** 记住过、现在不在线的：灰着列在最后，不能点 */
export function offline(n: Nas): Item {
  const host = n.lan || n.out ? new URL(n.lan || n.out).host : ''
  return {
    tag: tagOf(n.id),
    name: n.name,
    host,
    url: '',
    kind: n.lan ? 'lan' : 'out',
    confirm: false,
    off: true,
  }
}

/** 首页：记住的优先。auto 是不用选、直接打开的那台；gone 是记住过、现在不在线的 */
export function choose(known: Known[], mine: Nas[], near: Nas[], pub: string, all = false, gone: Nas[] = []) {
  const saved = known.flatMap((k) => mine.filter((n) => n.id === k.id).map((n) => itemOf(n, pub, k))).filter((x) => !!x)
  const others = near
    .filter((n) => n.pub === pub && !known.some((k) => k.id === n.id))
    .map((n) => itemOf(n, pub))
    .filter((x) => !!x)
  const items = [...saved, ...others]
  const shown = [...items, ...gone.map(offline)]
  if (all) return { items: shown, auto: null }
  const home = saved.filter((x) => x.kind === 'lan')
  // 同一个网络里还有没记住的（比如新装的一台），就列出来让人选，不直接跳到记住的那台
  const first = home.length ? [...home, ...others] : saved.length ? [...saved, ...others] : known.length ? [] : others
  return { items: shown, auto: first.length === 1 ? first[0] : null }
}

export const COOKIE = 'nas'
export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 400 * 86400,
  path: '/',
} as const

export function readKnown(v?: string): Known[] {
  try {
    const list: unknown = JSON.parse(v ?? '[]')
    return Array.isArray(list) ? list.filter((k) => isId(k?.id) && typeof k.host === 'string').map(({ id, host }) => ({ id, host })) : []
  } catch {
    return []
  }
}

/** 记住一台，最近的在前面，最多 6 台 */
export const remember = (list: Known[], id: string, host: string) => [{ id, host: host || list.find((k) => k.id === id)?.host || '' }, ...list.filter((k) => k.id !== id)].slice(0, 6)
