import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { drop, find, nearby, save, seen } from '../lib/store.ts'

const nas = (id: string, pub = '1.1.1.1', lan = 'http://' + id) => ({ id, name: id, lan, out: '', pub })
const ids = (l: { id: string }[]) => l.map((n) => n.id).sort()

test('上报、过期、换网络、关掉', async () => {
  mock.timers.enable({ apis: ['Date'], now: 1e12 })
  await save('x', nas('a'))
  await save('x', nas('b'))
  await save('x', nas('a'))
  assert.deepEqual(ids(await nearby('x', '1.1.1.1')), ['a', 'b'])
  assert.deepEqual(await find('x', ['a', 'x']), [nas('a')])
  mock.timers.tick(400_000)
  await save('x', nas('b'))
  mock.timers.tick(400_000)
  assert.deepEqual(ids(await nearby('x', '1.1.1.1')), ['b']) // a 太久没上报
  assert.deepEqual(await find('x', ['a']), [])
  await save('x', nas('b', '2.2.2.2'))
  assert.deepEqual(ids(await nearby('x', '2.2.2.2')), ['b'])
  assert.equal((await find('x', ['b']))[0].pub, '2.2.2.2')
  await drop('x', 'b', '2.2.2.2')
  assert.deepEqual(await nearby('x', '2.2.2.2'), [])
  assert.deepEqual(await find('x', ['b']), [])
})

test('同一个内网地址换了一台，旧的去掉', async () => {
  await save('x', nas('old', '5.5.5.5', 'http://192.168.1.9'))
  await save('x', nas('other', '5.5.5.5', 'http://192.168.1.8'))
  await save('x', nas('new', '5.5.5.5', 'http://192.168.1.9'))
  assert.deepEqual(ids(await nearby('x', '5.5.5.5')), ['new', 'other'])
  assert.deepEqual(await seen('x', ['old']), [])
})

test('记住的那台不在线也能查到', async () => {
  mock.timers.tick(10_000_000)
  await save('x', nas('z', '6.6.6.6'))
  mock.timers.tick(800_000)
  assert.deepEqual(await find('x', ['z']), [])
  assert.deepEqual(
    (await seen('x', ['z'])).map((x) => x.on),
    [false],
  )
})

test('同一个网络最多 20 台', async () => {
  for (let i = 0; i < 30; i++) await save('x', nas('n' + i, '3.3.3.3'))
  assert.equal((await nearby('x', '3.3.3.3')).length, 20)
})

test('不同程序的数据分开', async () => {
  await save('music', nas('m', '4.4.4.4'))
  assert.deepEqual(await nearby('x', '4.4.4.4'), [])
  assert.deepEqual(await find('x', ['m']), [])
  await drop('x', 'm', '4.4.4.4')
  assert.deepEqual(ids(await nearby('music', '4.4.4.4')), ['m'])
})
