import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { appOf, apps } from '../lib/apps.ts'

const noun = { zh: '音乐', en: 'music' }
const all = { 'a.com': { id: 'a', name: 'A', icon: '/a.svg', noun }, 'b.com': { id: 'b', name: 'B', icon: '/b.svg', noun } }
const of = (host?: string) => appOf(new Headers(host ? { host } : {}), all).id

test('按域名找程序', () => {
  assert.equal(of('b.com'), 'b')
  assert.equal(of('B.com:443'), 'b')
  for (const h of ['localhost:3000', 'x.vercel.app', 'constructor', undefined]) assert.equal(of(h), 'a')
})

test('配置没写错', () => {
  const list = Object.values(apps)
  assert.equal(new Set(list.map((x) => x.id)).size, list.length, 'id 重复')
  for (const [host, x] of Object.entries(apps)) {
    assert.match(host, /^[a-z0-9.-]+$/)
    assert.ok(existsSync('public' + x.icon), '没有图标 ' + x.icon)
  }
})
