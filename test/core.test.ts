import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choose, cleanName, idOf, itemOf, lanUrl, outUrl, publicIp, readKnown, remember, tagOf, type Nas } from '../lib/core.ts'

const nas = (c: string, o: Partial<Nas> = {}): Nas => ({ id: c.repeat(32), name: c, lan: 'http://192.168.1.5', out: '', pub: '1.1.1.1', ...o })
const k = (c: string, host = '') => ({ id: c.repeat(32), host })

test('特征码和 NAS 算得一样', () => {
  assert.equal(idOf('ab'.repeat(32)), '89fa2e2ba1c28aa743f90ed849184443')
  assert.match(tagOf(idOf('ab'.repeat(32))), /^[0-9a-f]{8}$/)
})

test('只跳内网', () => {
  for (const s of ['http://192.168.1.5', 'http://10.0.0.1:8088', 'https://172.31.2.3:8443']) assert.equal(lanUrl(s + '/x?y'), s)
  for (const s of [
    'http://8.8.8.8',
    'http://evil.com',
    'http://192.168.1.5.evil.com',
    'http://192.168.1.5@evil.com',
    'http://172.32.1.1',
    'http://100.64.0.1',
    'javascript:alert(1)',
    'http://127.0.0.1',
    '',
    null,
  ])
    assert.equal(lanUrl(s), '', String(s))
})

test('外网只能是 https 域名', () => {
  assert.equal(outUrl('https://nas.example.com:8443/a'), 'https://nas.example.com:8443')
  for (const s of ['http://nas.example.com', 'https://1.2.3.4', 'https://a:b@x.com', 'https://localhost', 'javascript:1']) assert.equal(outUrl(s), '', s)
})

test('公网地址', () => {
  const ip = (s: string) => publicIp(new Headers({ 'x-real-ip': s }))
  assert.equal(ip('1.2.3.4'), '1.2.3.4')
  assert.equal(ip('::ffff:1.2.3.4'), '1.2.3.4')
  assert.equal(ip('2001:db8:0:1::5'), ip('2001:0db8:0:1:aaaa:b:c:d'))
  assert.notEqual(ip('2001:db8:0:1::5'), ip('2001:db8:0:2::5'))
})

test('名字', () => {
  assert.equal(cleanName(' 客厅‮\n ', 'NAS'), '客厅')
  assert.equal(cleanName(null, 'NAS'), 'NAS')
})

test('陌生人看不到特征码和外网地址', () => {
  const n = nas('a', { out: 'https://x.com' })
  assert.ok(!JSON.stringify(itemOf(n, '1.1.1.1')).includes(n.id))
  assert.equal(itemOf(n, '2.2.2.2'), null)
})

test('选哪台', () => {
  const a = nas('a')
  const b = nas('b', { lan: 'http://192.168.1.6', out: 'https://b.com' })
  const pick = (...x: Parameters<typeof choose>) => choose(...x).auto?.name
  assert.equal(pick([], [], [a], '1.1.1.1'), 'a') // 只有一台
  assert.equal(pick([], [], [a, b], '1.1.1.1'), undefined)
  assert.equal(pick([k('b')], [b], [b], '1.1.1.1'), 'b') // 记住的那台
  assert.equal(pick([k('b')], [b], [a, b], '1.1.1.1'), undefined) // 同一网络里又多了一台没记住的：让人选
  assert.equal(pick([k('a'), k('b')], [a, b], [a, b], '1.1.1.1'), undefined) // 两台都记住了，也在同一网络：让人选
  assert.equal(pick([k('b')], [b], [a], '9.9.9.9'), 'b') // 在外面
  assert.equal(pick([k('b')], [], [a], '1.1.1.1'), undefined) // 记住的不在线，不自动去别人的
  assert.equal(pick([k('b')], [b], [a, b], '1.1.1.1', true), undefined)
  // 记住过、不在线的：灰着列出来，不会自动跳过去
  const r = choose([k('b')], [], [], '1.1.1.1', false, [b])
  assert.equal(r.auto, null)
  assert.deepEqual(
    r.items.map((x) => [x.name, x.off]),
    [['b', true]],
  )
})

test('外网第一次要确认', () => {
  const b = nas('b', { out: 'https://b.com:8443' })
  assert.equal(itemOf(b, '9.9.9.9', k('b'))?.confirm, true)
  assert.equal(itemOf(b, '9.9.9.9', k('b', 'b.com:8443'))?.confirm, false)
  assert.equal(itemOf(b, '9.9.9.9', k('b', 'old.com'))?.confirm, true)
  assert.equal(itemOf(b, '1.1.1.1', k('b'))?.confirm, false)
})

test('记住', () => {
  assert.deepEqual(readKnown('x'), [])
  assert.deepEqual(readKnown('[{"id":1}]'), [])
  assert.deepEqual(remember([k('a', 'a.com')], k('a').id, ''), [k('a', 'a.com')])
  assert.equal(
    remember(
      'abcdef'.split('').map((c) => k(c)),
      '0'.repeat(32),
      '',
    ).length,
    6,
  )
})
