import * as C from 'cannon-es'
import {
  WIDTH,
  wheel,
  specimenScale,
  DEPTH,
  ROOF,
  MAX_ITEMS,
  blocks,
  ring,
  specimen,
  clamp,
  dist,
  targetFor,
  cleanName,
  catalog,
  radii,
  masses,
  effects,
  when,
  fixedKinds,
} from './lab.js'
const { Vec3, Body, Quaternion } = C
const up = new Vec3(0, 1, 0)
const box = (x, y, z) => new C.Box(new Vec3(x / 2, y / 2, z / 2))
const round = (x) => Math.round(x * 1000) / 1000
const zero = () => ({ x: 0, z: 0, yaw: 0, pitch: -0.2, tool: 0 })
const num = (n, min, max) => (Number.isFinite(n) ? clamp(n, min, max) : 0)
const at = (o, b) => {
  o.x = b.position.x
  o.y = b.position.y
  o.z = b.position.z
}
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1
const START = [
  ['artifact', 0, 0.36, 2.5, 0],
  ['artifact', -6.4, 0.8, -4],
  ['artifact', 6.7, 1, -5],
  ['red', -8, 1, 5],
  ['box', -9.25, 1, 5],
  ['box', -8.6, 2.5, 5],
  ['spring', -7, 0.3, 10],
  ['ball', 14, 1, 1],
  ['ball', 16, 0.6, -4],
  ['fan', -14, 0.9, -2],
  ['gravity', 8, 1, 6],
  ['box', 9, 0.8, -10],
  ['anvil', -9, 1, -5],
  ['balloon', -4, 2, -11],
]
export class Lab {
  constructor(save) {
    this.world = new C.World({ gravity: new Vec3(0, -15, 0) })
    this.world.broadphase = new C.SAPBroadphase(this.world)
    this.world.defaultContactMaterial.friction = 0.4
    // Cannon multiplies the two material coefficients. The rat controller
    // handles braking itself, so surface friction must not fight its velocity.
    this.surface = new C.Material({ friction: Math.sqrt(0.4) })
    this.paws = new C.Material({ friction: 0 })
    this.world.defaultContactMaterial.restitution = 0.09
    this.things = new Map()
    this.links = []
    this.sticks = []
    this.rats = new Map()
    this.tick = 0
    this.next = 1
    this.events = []
    this.money = 60
    this.hoops = 0
    this.light = true
    this.research = {}
    this.reverse = 0
    const wall = (x, y, z, w, h, d, r = 0) => {
      const b = new Body({ shape: box(w, h, d), position: new Vec3(x, y, z), collisionFilterGroup: 1 })
      b.material = this.surface
      if (r) b.quaternion.setFromEuler(r, 0, 0)
      this.world.addBody(b)
    }
    wall(0, -0.5, 0, WIDTH * 2 + 2, 1, DEPTH * 2 + 2)
    wall(0, ROOF + 0.5, 0, WIDTH * 2 + 2, 1, DEPTH * 2 + 2)
    for (const s of [-1, 1]) {
      wall(s * (WIDTH + 0.5), 4, 0, 1, 12, DEPTH * 2 + 2)
      wall(0, 4, s * (DEPTH + 0.5), WIDTH * 2 + 2, 12, 1)
    }
    for (const a of blocks) wall(...a)
    const { x, y, z, radius, segments } = wheel
    this.drum = new Body({ type: Body.KINEMATIC, position: new Vec3(x, y, z), material: this.surface })
    for (let i = 0; i < segments; i++) {
      const angle = (i * 2 * Math.PI) / segments
      this.drum.addShape(
        box(0.535, 0.24, 1.88),
        new Vec3(-radius * Math.sin(angle), radius * Math.cos(angle), 0),
        new Quaternion().setFromEuler(0, 0, angle),
      )
    }
    this.drum.addShape(
      new C.Cylinder(radius, radius, 0.16, segments),
      new Vec3(0, 0, -0.86),
      new Quaternion().setFromEuler(Math.PI / 2, 0, 0),
    )
    this.world.addBody(this.drum)
    this.wheelAngle = 0
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      this.world.addBody(
        new Body({
          material: this.surface,
          shape: new C.Sphere(0.082),
          position: new Vec3(ring[0] + 0.93 * Math.cos(a), ring[1], ring[2] + 0.93 * Math.sin(a)),
        }),
      )
    }
    if (save?.version === 1) {
      this.light = save.light
      this.hoops = save.hoops
      this.money = save.money
      this.research = save.research
      for (const s of save.items) {
        // Move legacy starter gear to its new zone once. Preserve custom builds and links.
        const origin = START[s.id - 1]
        const oldPositions = [
          null,
          null,
          [-3.8, -2],
          [3.7, -3.6],
          [-3, 1],
          [-4, 1],
          [-3.5, 1],
          [-4.3, 4.5],
          [4.3, 0.5],
          [8, -4],
          [-8.7, -2.6],
          [7.7, 3.4],
          [4, -5.8],
          [-6.4, -3.7],
          [-2, -5.3],
        ]
        const old = oldPositions[s.id]
        const relocate =
          !save.expanded &&
          old &&
          Math.hypot(old[0] - s.x, old[1] - s.z) < 0.6 &&
          origin?.[0] === s.kind &&
          !save.links.some((l) => l.includes(s.id))
        const pos = relocate ? origin.slice(1, 4) : [s.x, s.y, s.z]
        const t = this.spawn(s.kind, ...pos, s.seed, s.id)
        t.b.quaternion.set(...s.q)
        t.o.on = s.on
        t.o.hp = s.hp
        t.o.temp = s.temp
        t.o.copy = s.copy
        t.o.fuse = s.fuse || 0
        this.next = Math.max(this.next, s.id + 1)
      }
      this.links = save.links
    } else for (const a of START) this.spawn(...a)
  }
  emit(type, o, msg = '', color = '', to = '') {
    this.events.push({ type, x: round(o.x), y: round(o.y), z: round(o.z), msg, color, to })
  }
  spawn(kind, x, y, z, seed = randomSeed(), id = this.next++) {
    const r = kind === 'artifact' ? radii.artifact * specimenScale(seed) : radii[kind] || 0.48,
      rat = kind === 'rat'
    const shape =
      kind === 'spring'
        ? box(1.8, 0.42, 1.8)
        : kind === 'fan'
          ? box(1.42, 1.25, 0.82)
          : ['ball', 'balloon', 'rat'].includes(kind) ||
              (kind === 'artifact' && [1, 2, 4, 5].includes(specimen(seed).shape))
            ? new C.Sphere(r)
            : box(r * 2, r * 2, r * 2)
    const o = {
      id,
      kind,
      x,
      y,
      z,
      temp: 20,
      q: [0, 0, 0, 1],
      on: kind === 'spring',
      scale: 1,
      tall: 1,
      fx: [],
      owner: 0,
      hp: 100,
    }
    const b = new Body({
      mass: rat ? 3 : masses[kind],
      shape,
      position: new Vec3(x, y, z),
      linearDamping: 0.14,
      angularDamping: 0.43,
      fixedRotation: rat,
      material: rat ? this.paws : this.surface,
      collisionFilterGroup: rat ? 2 : 4,
    })
    if (kind === 'ball') b.material = new C.Material({ friction: Math.sqrt(0.4), restitution: 0.69 })
    if (kind === 'balloon') b.linearDamping = 0.7
    if (kind === 'artifact') {
      o.seed = seed
      this.research[seed] ??= { seen: 0 }
    }
    const t = {
      o,
      b,
      r,
      shape,
      hit: 0,
      touch: 0,
      uv: 0,
      ground: 0,
      cd: {},
      lastScale: 1,
      lastTall: 1,
      rest: 0,
      spec: kind === 'artifact' ? specimen(seed) : null,
    }
    if (rat) {
      Object.assign(o, { hold: 0, yaw: 0, pitch: -0.2, tool: 0, jet: 0, link: 0 })
      t.input = zero()
      this.rats.set(id, t)
    }
    b.entity = t
    b.addEventListener('collide', ({ body, contact }) => {
      const v = Math.abs(contact.getImpactVelocityAlongNormal())
      if (v > 4.4 && !o.owner) {
        t.hit = 0.97
        if (v > 6.5) this.emit('hit', o)
        if (!rat && kind !== 'artifact' && o.hp > 0 && (v > 10.5 || kind === 'balloon'))
          o.hp -= Math.ceil((v - 7) * 5 + (kind === 'balloon' ? 100 : 0))
        if (t.bouncy) t.kick = true
      }
      if (body.entity && !rat && body.entity.o.kind !== 'rat') t.touch = 0.4
      if (t.sticky && !o.owner && body.entity && !body.entity.o.owner && body.entity.o.kind !== 'rat')
        t.attach = body.entity
    })
    this.world.addBody(b)
    this.things.set(id, t)
    return t
  }
  addRat(id, profile = {}, jet = 0) {
    const i = [0, 1, 2, 3].find((slot) => ![...this.rats.values()].some((v) => v.o.accent === slot)) ?? 0
    const t = this.spawn('rat', [0, -2.1, 2.25, -3.65][i] || 0, 0.55, 5.15, 0, id)
    let name = cleanName(profile.name)
    if ([...this.rats.values()].some((v) => v.o.name === name)) name = name.slice(0, 12) + ' ' + (i + 1)
    Object.assign(t.o, { name, fur: Math.floor(num(profile.fur, 0, 5)), accent: i, jet })
    return t
  }
  unstick(t) {
    this.sticks = this.sticks.filter((s) => {
      if (s.a !== t && s.b !== t) return true
      this.world.removeConstraint(s.c)
      return false
    })
  }
  remove(id) {
    const t = this.things.get(id)
    if (!t) return
    if (t.o.hold) this.drop(t)
    if (t.o.owner) this.drop(this.rats.get(t.o.owner))
    for (const p of this.rats.values()) if (p.o.link === id) p.o.link = 0
    this.links = this.links.filter((l) => !l.includes(id))
    this.unstick(t)
    this.world.removeBody(t.b)
    this.things.delete(id)
    this.rats.delete(id)
  }
  input(id, m) {
    const t = this.rats.get(id)
    if (!t || !m) return
    t.lastCommand = this.tick
    const a = t.input
    a.x = num(m.x, -1, 1)
    a.z = num(m.z, -1, 1)
    a.yaw = num(m.yaw, -100000, 100000)
    a.pitch = num(m.pitch, -1.51, 1.48)
    a.firstPerson = !!m.firstPerson
    a.tool = Math.floor(num(m.tool, 0, 4))
    a.run = !!m.run
    a.fly = !!m.fly
    a.fire = !!m.fire
    a.jump ||= !!m.jump
    a.rotate = !!m.rotate
    a.rx = (a.rx || 0) + num(m.rx, -2, 2)
    a.ry = (a.ry || 0) + num(m.ry, -2, 2)
    a.reach = num(m.reach, 1.4, 3.2) || 1.9
    const p = t.o
    p.pitch = a.pitch
    p.yaw = a.yaw
    p.tool = a.tool
    if (p.tool !== 4) p.link = 0
    if (m.action) this.act(t, m.action, m.item)
  }
  target(t) {
    return targetFor(
      t.o,
      Array.from(this.things.values(), (v) => v.o),
      [1, 2, 3].includes(t.o.tool) ? 8 : 3.65,
    )
  }
  drop(t, throwing = false) {
    const p = t.o,
      v = this.things.get(p.hold)
    if (!v) return
    const { o, b } = v
    p.hold = 0
    o.owner = 0
    b.collisionFilterMask = -1
    if (throwing) {
      const speed = b.mass > 7 ? 4 : o.kind === 'rat' ? 10 : 15,
        ang = t.input.firstPerson ? clamp(p.pitch + 0.23, -1.47, 1.52) : p.pitch * 0.8 + 0.42
      b.velocity.set(
        -Math.sin(p.yaw) * Math.cos(ang) * speed,
        Math.sin(ang) * speed + 1,
        -Math.cos(p.yaw) * Math.cos(ang) * speed,
      )
      if (o.kind === 'rat') v.toss = 0.6
      else if (o.kind !== 'fan') b.angularVelocity.set(2.4, -1, 1.8)
      v.thrownUntil = this.tick + 180
      this.emit('throw', o)
    } else b.velocity.scale(0.25, b.velocity)
  }
  act(t, action, item) {
    const p = t.o,
      notify = (text) => this.emit('note', p, text, '', p.id)
    if (action === 'respawn') {
      if (p.hold) this.drop(t)
      if (p.owner) this.drop(this.rats.get(p.owner))
      t.b.position.set(0, 2, 5.2)
      t.b.velocity.setZero()
      return
    }
    if (p.owner) return
    if (action === 'recall') {
      const itemToMove = this.things.get(item)
      if (!itemToMove?.spec || itemToMove.o.owner) return notify('That artifact is being held')
      this.unstick(itemToMove)
      const b = itemToMove.b
      b.position.set(
        clamp(p.x - Math.sin(p.yaw) * 2.4, 1.3 - WIDTH, WIDTH - 1.3),
        clamp(p.y + 1, 1.4, 7.4),
        clamp(p.z - Math.cos(p.yaw) * 2.4, 3.35 - DEPTH, DEPTH - 1.3),
      )
      b.velocity.setZero()
      b.angularVelocity.setZero()
      at(itemToMove.o, b)
      this.emit('poof', itemToMove.o, 'Artifact recalled')
      return
    }
    const choice = this.target(t),
      v = this.things.get(choice?.id)
    if (action === 'buy') {
      if (typeof item !== 'string' || !Object.hasOwn(catalog, item)) return
      const [name, cost] = catalog[item]
      if (this.money < cost) return notify('Need more cheese')
      if (item === 'jet') {
        if (p.jet > 0) return notify('Jetpack already equipped')
        p.jet = 45
      } else {
        if (this.things.size - this.rats.size >= MAX_ITEMS) return notify('Lab full! Recycle an item with X.')
        const source = this.things.get(p.hold)
        if (item === 'clone' && !source?.spec) return notify('Hold an artifact to copy it')
        const spot = p.z - Math.cos(p.yaw) * 2.65
        const spawn = this.spawn(
          item === 'clone' ? 'artifact' : item,
          clamp(p.x - Math.sin(p.yaw) * 2.65, 1.5 - WIDTH, WIDTH - 1.5),
          clamp(p.y + 2, 2, 7.7),
          clamp(spot, 3.6 - DEPTH, DEPTH - 1.5),
          item === 'clone' ? source.o.seed : undefined,
        )
        if (item === 'clone') spawn.o.copy = true
        this.emit('poof', spawn.o)
      }
      this.money -= cost
      this.emit('coin', p, name + ' delivered')
    }
    if (action === 'pickup') {
      if (p.hold) return this.drop(t)
      if (choice?.id === 'light') return this.act(t, 'lights')
      if (choice?.id === 'hatch') return this.act(t, 'buy', 'artifact')
      if (!v || v.o.owner || v.o.hold) return
      this.unstick(v)
      v.o.owner = p.id
      p.hold = v.o.id
      v.b.collisionFilterMask = ~2
      this.emit('pick', v.o)
    }
    if (action === 'lights') {
      this.light = !this.light
      this.emit('switch', p, this.light ? 'Lights on' : 'Lights off')
    }
    if (action === 'recycle' && p.hold && v?.o.kind !== 'rat') {
      this.emit('poof', v.o, 'Recycled ' + (v.spec?.name || catalog[v.o.kind][0]))
      this.remove(p.hold)
      return
    }
    if (action === 'use' && v && fixedKinds.includes(v.o.kind)) {
      if (v.o.kind === 'bomb') {
        v.o.fuse ||= 3
        this.emit('switch', v.o, 'Fuse lit!')
      } else {
        v.o.on = !v.o.on
        this.emit('switch', v.o, catalog[v.o.kind][0] + (v.o.on ? ' on' : ' off'))
      }
    }
    if (action === 'fire') {
      if (!p.tool) {
        if (p.hold) this.drop(t, true)
        else if (v) this.act(t, 'pickup')
        return
      }
      if (p.tool === 4) {
        if (!v || v.o.kind === 'rat') {
          p.link = 0
          return notify('Aim at an object')
        }
        if (!p.link) {
          p.link = v.o.id
          return notify('Select another object')
        }
        const link = [p.link, v.o.id]
        p.link = 0
        if (link[0] === link[1]) return notify('Link cancelled')
        const i = this.links.findIndex((l) => l.includes(link[0]) && l.includes(link[1]))
        if (i >= 0) {
          this.links.splice(i, 1)
          return notify('Spring removed')
        }
        if (this.links.length >= 30) return notify('Remove a spring first')
        this.links.push(link)
        this.emit('spring', p, 'Spring attached')
      } else if (v) t.burst = 0.3
    }
  }
  control(t, dt) {
    const { o: p, b, input: a } = t
    t.toss = Math.max(0, (t.toss || 0) - dt)
    if (p.owner) {
      p.inWheel = p.wheeling = false
      p.beam = 0
      if (a.jump) {
        this.drop(this.rats.get(p.owner))
        b.velocity.y = 6
      }
      a.jump = false
      return
    }
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      speed = (a.run ? 8 : 5.4) / Math.max(1, Math.hypot(a.x, a.z))
    if (!t.toss) {
      const k = t.ground > 0 ? 0.27 : 0.105
      b.velocity.x += ((c * a.x + s * a.z) * speed - b.velocity.x) * k
      b.velocity.z += ((c * a.z - s * a.x) * speed - b.velocity.z) * k
    }
    p.walk = Math.hypot(b.velocity.x, b.velocity.z)
    const stride = (c * a.x + s * a.z) * speed
    p.inWheel = t.treadUntil >= this.tick && !a.jump && Math.abs(p.z - wheel.z) < 0.97 && p.y < wheel.y - 0.35
    p.wheeling = p.inWheel && Math.abs(stride) > 1
    if (p.wheeling) {
      this.drive -= stride / wheel.radius
      b.velocity.x += (this.drum.angularVelocity.z * wheel.radius - (p.x - wheel.x) * 2.5) * 0.27
    }
    if (p.wheeling) {
      p.walk = 6
      t.wheelTime = (t.wheelTime || 0) + dt
      if (t.wheelTime >= 3) {
        this.money += 5
        t.wheelTime = 0
        this.emit('coin', p, 'Wheel power!  +5 cheese')
      }
    }
    p.air = t.ground <= 0
    if (a.jump && t.ground > 0) {
      b.velocity.y = 7.2
      t.ground = 0
      this.emit('jump', p)
    }
    p.flying = a.fly && p.jet > 0
    if (p.flying) {
      p.jet = Math.max(0, p.jet - dt)
      b.velocity.y = Math.min(6, b.velocity.y + dt * 32)
    }
    a.jump = false
    t.ground -= dt
    const v = this.things.get(p.hold)
    if (v) {
      const heavy = v.b.mass > 7
      const size = v.r * v.o.scale
      const r = Math.max(
        (a.reach || 1.9) + (a.firstPerson ? 0.34 : 0),
        size * (a.firstPerson ? 3.37 : 2) + 0.32,
      )
      const d = r * Math.cos(p.pitch * (a.firstPerson ? 1 : 0.65))
      const offset = a.firstPerson ? 0 : 0.48
      const height = p.y + (a.firstPerson ? 0.91 : 1.2) + Math.sin(p.pitch) * r
      const dest = new Vec3(
        p.x - s * d + c * offset,
        heavy ? v.r : clamp(height, size + 0.06, ROOF - size),
        p.z - c * d - s * offset,
      )
      const delta = dest.vsub(v.b.position)
      if (delta.length() > Math.max(5, r * 1.95)) this.drop(t)
      else {
        const k = heavy ? 3.4 : 11
        delta.scale(k, delta)
        if (delta.length() > 19) delta.scale(19 / delta.length(), delta)
        v.b.velocity.lerp(delta, 0.42, v.b.velocity)
        v.b.angularVelocity.scale(0.63, v.b.angularVelocity)
        if (a.rotate && !heavy && v.o.kind !== 'rat') {
          const q = new Quaternion().setFromAxisAngle(new Vec3(c, 0, -s), a.ry || 0)
          const yaw = new Quaternion().setFromAxisAngle(up, a.rx || 0)
          yaw.mult(q).mult(v.b.quaternion, v.b.quaternion)
          v.b.quaternion.normalize()
        }
      }
    }
    a.ry = 0
    a.rx = 0
    t.burst = Math.max(0, (t.burst || 0) - dt)
    p.beam = 0
    if ((a.fire || t.burst) && p.tool > 0 && p.tool < 4) {
      const q = this.target(t),
        target = this.things.get(q?.id)
      if (target && q.kind !== 'rat') {
        p.beam = q.id
        if (p.tool === 3) target.uv = 0.65
        else q.temp = clamp(q.temp + dt * (p.tool === 1 ? 110 : -110), -75, 150)
      }
    }
  }
  field(t, dt, all) {
    const { o, b } = t
    if (o.kind === 'balloon') {
      if (o.on) b.velocity.y += dt * (46 - b.velocity.y * 5)
      else b.velocity.y += dt * (15 + (1.54 - o.y) * 3 - b.velocity.y * 0.85)
    }
    if (o.kind === 'ball') {
      if (
        t.prevY > ring[1] &&
        o.y <= ring[1] &&
        Math.hypot(o.x - ring[0], o.z - ring[2]) < 0.75 &&
        !o.owner
      ) {
        this.hoops++
        this.money += 12
        this.emit('win', o, 'Swish! +12 cheese')
      }
      t.prevY = o.y
    }
    if (o.fuse > 0) {
      o.fuse -= dt
      if (o.fuse <= 0) {
        this.emit('boom', o, 'BOOM!')
        for (const v of all) {
          const d = dist(v.o, o)
          if (d > 5.8 || t === v) continue
          const kick = v.b.position.vsub(b.position)
          kick.y += 1
          kick.scale(19 / (1 + d * d * 0.15), kick)
          v.b.velocity.vadd(kick, v.b.velocity)
          if (!v.spec && v.o.kind !== 'rat') v.o.hp -= Math.max(0, 125 - 29 * d)
          if (v.o.kind === 'rat') v.toss = 0.5
        }
        o.hp = 0
      }
    }
    if (!o.on || o.owner) return
    if (o.kind === 'fan' || o.kind === 'gravity' || o.kind === 'spring') {
      const axis = b.quaternion.vmult(o.kind === 'fan' ? new Vec3(0, 0.22, 1) : up)
      for (const v of all) {
        const d = dist(o, v.o)
        if (t === v || d > 6.5 || v.o.owner) continue
        if (o.kind === 'gravity' && d < 3.3) {
          v.b.velocity.y += dt * (17 - v.b.velocity.y * 2.2)
        } else if (o.kind === 'fan' && axis.dot(v.b.position.vsub(b.position)) > d * 0.81) {
          const f = axis.scale((dt * 48) / Math.sqrt(v.b.mass))
          v.b.velocity.vadd(f, v.b.velocity)
        } else if (
          o.kind === 'spring' &&
          Math.hypot(v.o.x - o.x, v.o.z - o.z) < 1.14 &&
          v.o.y > o.y &&
          v.o.y < o.y + v.r + 0.38 &&
          v.b.velocity.y < 1
        ) {
          v.b.velocity.y = 12.8
          this.emit('spring', o)
        }
      }
    }
  }
  artifact(t, dt, all) {
    const { o, b, spec } = t
    const others = all.filter((n) => n !== t && n.o.kind !== 'rat' && dist(n.o, o) < 4)
    const near = Math.min(...[...this.rats.values()].map((n) => dist(n.o, o)))
    const close = (fn) => others.some((n) => dist(o, n.o) < 2.15 && fn(n))
    const speed = b.velocity.length()
    t.rest = speed < 0.22 ? t.rest + dt : 0
    const active = {
      always: true,
      hot: o.temp > 50,
      cold: o.temp < 0,
      still: t.rest > 0.62,
      carried: !!o.owner,
      impact: t.hit > 0,
      lit: t.uv > 0,
      bright: this.light || t.uv > 0,
      dark: !this.light && !t.uv,
      near: near < 1.85,
      away: near > 4,
      flipped: b.quaternion.vmult(up).y < -0.48,
      high: o.y > 3,
      moving: speed > 3,
      red: close((n) => n.o.kind === 'red'),
      metal: close((n) => n.o.kind === 'anvil'),
      pair: close((n) => n.spec),
      touch: t.touch > 0,
      glowing: close((n) => n.o.fx.includes('glow') || n.o.seed === 0 || n.uv > 0),
      spring: this.links.some((l) => l.includes(o.id)),
    }
    const info = this.research[o.seed]
    const fx = []
    spec.rules.forEach(([c, e], i) => {
      if (!active[c]) return
      fx.push(e)
      if ((near < 8 || t.thrownUntil >= this.tick) && !(info.seen & (1 << i))) {
        info.seen |= 1 << i
        const reward = info.seen === 7 ? 50 : 20
        this.money += reward
        this.emit('win', o, spec.name + ' • ' + effects[e] + ' ' + when[c] + '   +' + reward)
      }
    })
    o.fx = fx
    o.uv = t.uv > 0
    let scale = 1,
      tall = 1
    t.sticky = fx.includes('sticky')
    t.bouncy = fx.includes('bounce')
    if (!t.sticky) this.unstick(t)
    if (
      t.sticky &&
      t.attach &&
      !o.owner &&
      !t.attach.o.owner &&
      !this.sticks.some((s) => s.a === t) &&
      this.things.has(t.attach.o.id)
    ) {
      const c = new C.LockConstraint(b, t.attach.b, { maxForce: 260 })
      this.sticks.push({ c, a: t, b: t.attach })
      this.world.addConstraint(c)
    }
    t.attach = null
    b.collisionFilterMask = o.owner ? ~2 : fx.includes('phase') ? 1 : -1
    for (const e of fx) {
      const ready = (t.cd[e] || 0) < this.tick
      switch (e) {
        case 'float':
          b.velocity.y += dt * (21 - 1.8 * b.velocity.y)
          break
        case 'expand':
          scale *= 1.95
          break
        case 'shrink':
          scale *= 0.5
          break
        case 'pulse':
          scale *= 1 + 0.24 * Math.sin(this.tick * 0.11)
          break
        case 'stretch':
          tall = 2.45
          break
        case 'spin':
          b.angularVelocity.y = 10
          break
        case 'bounce':
          if (t.kick) b.velocity.y = 9
          break
        case 'jump':
          if (ready && !o.owner) {
            b.velocity.y = 8
            t.cd[e] = this.tick + 80
          }
          break
        case 'confetti':
          if (ready) {
            this.emit('spark', o)
            t.cd[e] = this.tick + 20
          }
          break
        case 'blink':
          if (ready && !o.owner) {
            this.emit('poof', o)
            b.position.set(Math.random() * 12 - 6, 2, Math.random() * 10 - 5)
            t.cd[e] = this.tick + 220
          }
          break
        case 'swap': {
          const v = others.find((n) => !n.o.owner)
          if (ready && v && !o.owner) {
            const pos = v.b.position.clone()
            v.b.position.copy(b.position)
            b.position.copy(pos)
            this.emit('poof', o)
            t.cd[e] = this.tick + 140
          }
          break
        }
        case 'clone':
          if (!info.cloned && this.things.size < MAX_ITEMS) {
            info.cloned = true
            this.spawn('artifact', o.x, o.y + 1.3, o.z, o.seed).o.copy = true
            this.emit('poof', o)
          }
          break
        case 'shock':
          if (ready && near < 4) {
            for (const rat of this.rats.values()) if (dist(o, rat.o) < 4) rat.b.velocity.y = 10
            this.emit('spring', o)
            t.cd[e] = this.tick + 110
          }
          break
        case 'reverse':
          if (ready) {
            this.reverse = 1.4
            t.cd[e] = this.tick + 380
          }
          break
        case 'attract':
        case 'repel':
        case 'orbit':
        case 'freeze':
        case 'heat':
        case 'slow':
          for (const v of others) {
            if (e === 'slow') v.b.velocity.scale(0.88, v.b.velocity)
            else if (e === 'heat' || e === 'freeze')
              v.o.temp = clamp(v.o.temp + dt * (e === 'heat' ? 55 : -55), -75, 150)
            else {
              const d = b.position.vsub(v.b.position)
              if (e === 'orbit') d.set(d.z * 0.8 + d.x * 0.5, 1, -d.x * 0.8 + d.z * 0.5)
              d.scale(dt * 10 * (e === 'repel' ? -1 : 1), d)
              v.b.velocity.vadd(d, v.b.velocity)
            }
          }
      }
    }
    t.kick = false
    o.scale += (scale - o.scale) * 0.12
    o.tall += (tall - o.tall) * 0.12
    if (Math.abs(t.lastScale - o.scale) > 0.005 || Math.abs(t.lastTall - o.tall) > 0.005) {
      const r = t.r * o.scale
      if (t.shape.halfExtents) {
        t.shape.halfExtents.set(r, r * o.tall, r)
        t.shape.updateConvexPolyhedronRepresentation()
      } else t.shape.radius = r * Math.sqrt(o.tall)
      t.shape.updateBoundingSphereRadius()
      b.updateBoundingRadius()
      b.updateMassProperties()
      t.lastScale = o.scale
      t.lastTall = o.tall
      b.aabbNeedsUpdate = true
    }
  }
  step() {
    const dt = 1 / 60
    this.tick++
    this.reverse = Math.max(0, this.reverse - dt)
    this.world.gravity.y = this.reverse ? 8 : -15
    const all = [...this.things.values()]
    this.drive = 0
    for (const t of this.rats.values()) {
      if (this.tick - t.lastCommand > 60)
        t.input = { ...zero(), yaw: t.o.yaw, pitch: t.o.pitch, tool: t.o.tool }
      this.control(t, dt)
    }
    for (const t of all) {
      const { o, b } = t
      o.temp += (20 - o.temp) * 0.0018
      t.hit = Math.max(0, t.hit - dt)
      t.touch = Math.max(0, t.touch - dt)
      t.uv = Math.max(0, t.uv - dt)
      if (t.spec) this.artifact(t, dt, all)
      else this.field(t, dt, all)
      if (b.velocity.length() > 26) b.velocity.scale(26 / b.velocity.length(), b.velocity)
      if (b.angularVelocity.length() > 16)
        b.angularVelocity.scale(16 / b.angularVelocity.length(), b.angularVelocity)
    }
    for (const [a, b] of this.links) {
      const x = this.things.get(a).b,
        y = this.things.get(b).b
      const n = y.position.vsub(x.position),
        len = n.normalize()
      const force = clamp((len - 1.8) * 32 + y.velocity.vsub(x.velocity).dot(n) * 3.7, -50, 110)
      x.applyForce(n.scale(force))
      y.applyForce(n.scale(-force))
    }
    this.drum.angularVelocity.z +=
      (clamp(this.drive, -4, 4) - this.drum.angularVelocity.z) * (this.drive ? 0.18 : 0.035)
    this.wheelAngle += this.drum.angularVelocity.z * dt

    this.world.step(dt)
    for (const contact of this.world.contacts) {
      const { bi, bj, ni } = contact
      if (ni.y < -0.42 && bi.entity?.input) bi.entity.ground = 0.105
      if (ni.y > 0.42 && bj.entity?.input) bj.entity.ground = 0.105
      const rider = bi === this.drum ? bj.entity : bj === this.drum ? bi.entity : null
      if (
        rider?.input &&
        Math.abs(ni.y) > 0.45 &&
        rider.o.y < wheel.y &&
        Math.abs(rider.o.x - wheel.x) < 2.1 &&
        Math.abs(rider.o.z - wheel.z) < 1
      )
        rider.treadUntil = this.tick + 9
      if (bi.entity && bj.entity) {
        bi.entity.touch = bj.entity.touch = 0.2
        for (const [a, b] of [
          [bi.entity, bj.entity],
          [bj.entity, bi.entity],
        ])
          if (a.sticky && !a.o.owner && !b.o.owner && !b.input) a.attach = b
      }
    }
    for (const t of all) {
      const { o, b } = t
      if (o.hp <= 0) {
        this.emit('break', o, catalog[o.kind][0] + ' broke!')
        this.remove(o.id)
        continue
      }
      if (!(
        Math.abs(b.position.x) < WIDTH + 0.5 &&
        Math.abs(b.position.z) < DEPTH + 0.5 &&
        b.position.y > -0.6 &&
        b.position.y < 9.6
      )) {
        b.position.set(0, 1.5, t.input ? 5 : -4)
        b.velocity.setZero()
        b.angularVelocity.setZero()
        b.quaternion.set(0, 0, 0, 1)
      }
      at(o, b)
    }
  }
  snapshot() {
    const objects = Array.from(this.things.values(), ({ o, b }) => {
      const v = { ...o, q: b.quaternion.toArray().map(round) }
      for (const k in v) if (typeof v[k] === 'number' && k !== 'seed') v[k] = round(v[k])
      return v
    })
    return {
      tick: this.tick,
      wheelAngle: this.wheelAngle,
      objects,
      links: this.links,
      money: this.money,
      hoops: this.hoops,
      light: this.light,
      reverse: !!this.reverse,
      research: this.research,
    }
  }
  save() {
    const { objects, links, money, hoops, light, research } = this.snapshot()
    return {
      version: 1,
      expanded: true,
      items: objects.filter((o) => o.kind !== 'rat'),
      links,
      money,
      hoops,
      light,
      research,
      jet: this.rats.get('host')?.o.jet || 0,
    }
  }
}
