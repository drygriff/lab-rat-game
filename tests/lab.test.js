import test from 'node:test'
import assert from 'node:assert/strict'
import { Lab } from '../src/sim.js'
import {
  effects,
  conditions,
  specimen,
  MAX_ITEMS,
  ring,
  WIDTH,
  DEPTH,
  wheel,
  specimenScale,
} from '../src/lab.js'
function lab() {
  const l = new Lab()
  for (const id of [...l.things.keys()]) if (id !== 1) l.remove(id)
  l.addRat('host')
  return l
}
const go = (l, n = 1) => {
  for (let i = 0; i < n; i++) l.step()
}
const command = (l, action, fields = {}) =>
  l.input('host', { action, pitch: -0.276, reach: 2.06, firstPerson: true, ...fields })
test('walking and sprinting reach full speed on the floor and keep it through a jump', () => {
  for (const [run, speed] of [
    [false, 5.4],
    [true, 8],
  ]) {
    const l = lab()
    l.remove(1)
    const rat = l.rats.get('host')
    go(l, 20)
    l.input('host', { z: -1, run })
    go(l, 26)
    assert.ok(rat.ground > 0)
    assert.ok(Math.abs(-rat.b.velocity.z - speed) < 0.15)
    l.input('host', {})
    go(l, 16)
    assert.ok(Math.abs(rat.b.velocity.z) < 0.1)
    l.input('host', { z: -1, run })
    go(l, 26)
    l.input('host', { z: -1, run, jump: true })
    go(l, 14)
    assert.ok(rat.o.y > 1)
    assert.ok(Math.abs(-rat.b.velocity.z - speed) < 0.25)
  }
})
test('the wheel blocks passage, runs from tread contact and lets the rat exit', () => {
  const l = lab(),
    p = l.rats.get('host')
  p.b.position.set(wheel.x, 0.5, wheel.z + 5)
  const move = (x, z, n) => {
    for (let i = 0; i < n; i++) {
      l.input('host', { x, z })
      l.step()
    }
  }
  move(0, -1, 90)
  assert.ok(p.o.inWheel && p.o.z > wheel.z - 0.5)
  assert.equal(l.wheelAngle, 0)
  move(1, 0, 210)
  assert.ok(l.wheelAngle < -5 && Math.abs(p.o.x - wheel.x) < 1)
  assert.equal(l.money, 65)
  const angle = l.wheelAngle
  move(-1, 0, 90)
  assert.ok(l.wheelAngle > angle)
  move(0, 1, 90)
  assert.ok(!p.o.inWheel && p.o.z > wheel.z + 4)
  const ball = l.spawn('ball', wheel.x - 4, wheel.y, wheel.z)
  ball.b.velocity.x = 10
  go(l, 18)
  assert.ok(ball.o.x < wheel.x - wheel.radius)
})
test('artifact sizes vary, match collisions and survive saving far from the center', () => {
  const l = lab()
  const sizes = new Set()
  for (let i = 10; i < 20; i++) {
    const t = l.spawn('artifact', 17, 1, i - 15, i)
    sizes.add(t.r)
    assert.equal(t.r, 0.51 * specimenScale(i))
  }
  assert.equal(sizes.size, 10)
  const loaded = new Lab(l.save())
  go(loaded, 5)
  assert.ok(loaded.things.get(15).o.x > 15)
  assert.equal(loaded.things.get(15).r, l.things.get(15).r)
})
test('10,000 seeds have stable, distinct, fully defined modular rules', () => {
  const combinations = new Set(),
    triggers = new Set(),
    behaviors = new Set()
  for (let seed = 0; seed < 10000; seed++) {
    const s = specimen(seed)
    assert.deepEqual(s, specimen(seed))
    combinations.add(JSON.stringify(s))
    assert.equal(new Set(s.rules.map((r) => r[0])).size, 3)
    assert.equal(new Set(s.rules.map((r) => r[1])).size, 3)
    for (const [c, e] of s.rules) {
      triggers.add(c)
      behaviors.add(e)
    }
  }
  assert.equal(combinations.size, 10000)
  assert.deepEqual(triggers, new Set(Object.keys(conditions)))
  assert.deepEqual(behaviors, new Set(Object.keys(effects)))
})
test('first specimen is solvable with three actions including a long throw', () => {
  const l = lab()
  go(l, 60)
  command(l, 'pickup')
  go(l, 30)
  assert.equal(l.research[0].seen, 1)
  assert.equal(l.money, 80)
  command(l, 'fire', { tool: 1 })
  go(l, 28)
  assert.equal(l.research[0].seen, 3)
  assert.ok(l.things.get(1).o.scale > 1.45)
  command(l, 'fire')
  go(l, 120)
  assert.equal(l.research[0].seen, 7)
  assert.equal(l.money, 150)
  command(l, 'recall', { item: 1 })
  go(l)
  assert.ok(l.things.get(1).o.z > 1)
  assert.equal(l.money, 150)
})
test('ownership is exclusive, jumping escapes, and disconnect frees a held item', () => {
  const l = lab(),
    a = l.rats.get('host')
  const b = l.addRat('guest')
  b.b.position.set(0, 0.52, 3.94)
  go(l, 20)
  command(l, 'pickup')
  assert.equal(a.o.hold, 'guest')
  l.input('guest', { action: 'pickup' })
  assert.equal(b.o.hold, 0)
  l.input('guest', { jump: true })
  go(l)
  assert.equal(a.o.hold, 0)
  assert.equal(b.o.owner, 0)
  l.input('guest', { action: 'pickup' })
  assert.equal(b.o.hold, 1)
  command(l, 'pickup')
  assert.equal(a.o.hold, 0)
  l.remove('guest')
  assert.equal(l.things.get(1).o.owner, 0)
})
test('spring links toggle, survive save and are removed with a recycled item', () => {
  const l = lab()
  const second = l.spawn('box', 2.6, 0.63, 5.15)
  const connect = () => {
    command(l, 'fire', { tool: 4 })
    command(l, 'fire', { tool: 4, yaw: -Math.PI / 2 })
  }
  connect()
  assert.deepEqual(l.links, [[1, second.o.id]])
  connect()
  assert.equal(l.links.length, 0)
  connect()
  go(l, 30)
  const copy = new Lab(JSON.parse(JSON.stringify(l.save())))
  copy.addRat('host')
  go(copy, 10)
  assert.deepEqual(copy.links, l.links)
  command(copy, 'pickup')
  command(copy, 'recycle')
  assert.equal(copy.links.length, 0)
})
test('cloning copies the original seed, with shared progress and no duplicate award', () => {
  const l = lab()
  command(l, 'pickup')
  go(l)
  command(l, 'buy', { item: 'clone' })
  const copy = [...l.things.values()].find((v) => v.o.copy)
  assert.equal(l.money, 45)
  assert.equal(copy.o.seed, 0)
  assert.deepEqual(copy.spec, specimen(0))
  const saved = l.save(),
    back = new Lab(saved)
  assert.deepEqual(back.research, saved.research)
  assert.equal(back.things.get(1).o.owner, 0)
  command(l, 'buy', { item: 'jet' })
  assert.equal(l.money, 45)
  command(l, 'buy', { item: '__proto__' })
  assert.equal(l.money, 45)
})
test('tools cool, illuminate, rotate and operate powered devices', () => {
  const l = lab()
  go(l, 30)
  command(l, 'fire', { tool: 2 })
  go(l, 18)
  assert.ok(l.things.get(1).o.temp < 0)
  command(l, 'fire', { tool: 3 })
  go(l)
  assert.ok(l.things.get(1).o.uv)
  command(l, 'pickup', { rotate: true, ry: 1.7 })
  go(l)
  assert.ok(Math.abs(l.things.get(1).b.quaternion.x) > 0.6)
  command(l, 'recycle')
  const bomb = l.spawn('bomb', 0, 1, 3)
  command(l, 'use')
  go(l, 185)
  assert.ok(!l.things.has(bomb.o.id))
  assert.ok(l.events.some((e) => e.type === 'boom'))
})
test('basket rewards a downward shot once, then persists', () => {
  const l = lab()
  l.spawn('ball', ring[0], 4, ring[2])
  go(l, 120)
  assert.equal(l.hoops, 1)
  assert.equal(l.money, 72)
  assert.equal(new Lab(l.save()).hoops, 1)
})
test('four rats and a crowded lab stay finite and respect the item limit', () => {
  const l = lab()
  l.addRat('b')
  l.addRat('c')
  l.addRat('d')
  for (let i = 2; i <= MAX_ITEMS; i++)
    l.spawn('artifact', ((i % 8) - 4) * 1.25, 1 + Math.floor(i / 32) * 2, Math.floor(i / 8) * 1.5 - 5, i)
  command(l, 'buy', { item: 'artifact' })
  assert.equal(l.things.size, MAX_ITEMS + 4)
  for (let i = 0; i < 360; i++) {
    if (i % 20 === 0) command(l, 'fire', { tool: (i % 3) + 1, x: 1, yaw: i / 60 })
    go(l)
  }
  for (const o of l.snapshot().objects) {
    assert.ok([o.x, o.y, o.z, ...o.q].every(Number.isFinite))
    assert.ok(Math.abs(o.x) < WIDTH + 0.5 && Math.abs(o.z) < DEPTH + 0.5 && o.y < 10)
  }
})
