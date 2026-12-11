import { getCache } from '@vercel/functions'
import type { Nas } from './core.ts'

/** NAS 每 EVERY 秒上报一次；超过 TTL 没上报就当作不在线 */
export const EVERY = 1800
const TTL = 4500
const MOST = 20 // 同一个公网地址下最多记几台

type Entry = Nas & { at: number }

// 不用数据库：在 Vercel 上放它自带的 Runtime Cache，几个实例共用；别的地方放内存。
// 缓存万一被清掉，NAS 下次上报就补回来了。
type Box = { get(key: string): Promise<unknown>; set(key: string, v: unknown): Promise<unknown>; delete(key: string): Promise<unknown> }
const g = globalThis as { __box?: Map<string, unknown> }
const mem = (g.__box ??= new Map())
const memory = (app: string): Box => ({ get: async (k) => mem.get(app + k), set: async (k, v) => mem.set(app + k, v), delete: async (k) => mem.delete(app + k) })

/** 每个程序的数据分开放 */
function box(app: string): Box {
  if (!process.env.VERCEL) return memory(app)
  const c = getCache({ namespace: 'go-' + app })
  return { get: (k) => c.get(k), set: (k, v) => c.set(k, v, { ttl: TTL }), delete: (k) => c.delete(k) }
}

const online = (n?: Entry | null): n is Entry => !!n && n.at > Date.now() - TTL * 1000
const bare = ({ id, name, lan, out, pub }: Entry): Nas => ({ id, name, lan, out, pub })
const list = async (b: Box, pub: string) => (((await b.get(`ip:${pub}`)) ?? []) as Entry[]).filter(online)

export async function save(app: string, n: Nas) {
  const b = box(app)
  const now = { ...n, at: Date.now() }
  const near = [now, ...(await list(b, n.pub)).filter((x) => x.id !== n.id)].slice(0, MOST)
  await Promise.all([b.set(`nas:${n.id}`, now), b.set(`ip:${n.pub}`, near)])
}

export async function drop(app: string, id: string, pub: string) {
  const b = box(app)
  const near = (await list(b, pub)).filter((x) => x.id !== id)
  await Promise.all([b.delete(`nas:${id}`), b.set(`ip:${pub}`, near)])
}

/** 按特征码找，不在线的不返回 */
export async function find(app: string, ids: string[]): Promise<Nas[]> {
  const b = box(app)
  const all = (await Promise.all(ids.map((id) => b.get(`nas:${id}`)))) as (Entry | null | undefined)[]
  return all.filter(online).map(bare)
}

/** 同一个公网地址下的 */
export const nearby = async (app: string, pub: string): Promise<Nas[]> => (await list(box(app), pub)).map(bare)
