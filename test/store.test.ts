import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { drop, find, nearby, save } from '../lib/store.ts'

const nas = (id: string, pub = '1.1.1.1') => ({ id, name: id, lan: 'http://192.168.1.5', out: '', pub })
const ids = (l: { id: string }[]) => l.map((n) => n.id).sort()

test('上报、过期、换网络、关掉', async () => {
  mock.timers.enable({ apis: ['Date'], now: 1e12 })
  await save('x', nas('a'))
  await save('x', nas('b'))
  await save('x', nas('a'))
  assert.deepEqual(ids(await nearby('x', '1.1.1.1')), ['a', 'b'])
  assert.deepEqual(await find('x', ['a', 'x']), [nas('a')])
  mock.timers.tick(3000_000)
  await save('x', nas('b'))
  mock.timers.tick(3000_000)
  assert.deepEqual(ids(await nearby('x', '1.1.1.1')), ['b']) // a 太久没上报
  assert.deepEqual(await find('x', ['a']), [])
  await save('x', nas('b', '2.2.2.2'))
  assert.deepEqual(ids(await nearby('x', '2.2.2.2')), ['b'])
  assert.equal((await find('x', ['b']))[0].pub, '2.2.2.2')
  await drop('x', 'b', '2.2.2.2')
  assert.deepEqual(await nearby('x', '2.2.2.2'), [])
  assert.deepEqual(await find('x', ['b']), [])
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
