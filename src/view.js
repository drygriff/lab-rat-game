import * as T from 'three'
import { Hands } from './hands.js'
import { enclosure } from './enclosure.js'
import { prop, bitmap, plane, sign, box, light, group } from './models.js'
import { blocks, clamp, radii, WIDTH, DEPTH, specimenScale } from './lab.js'
const vec = (x, y, z) => new T.Vector3(x, y, z)
const bounds = blocks
  .filter((a) => a[7] !== 'ramp')
  .map(([x, y, z, w, h, d]) =>
    new T.Box3(vec(x - w / 2, y - h / 2, z - d / 2), vec(x + w / 2, y + h / 2, z + d / 2)).expandByScalar(
      0.15,
    ),
  )
const beams = [0xffffff, 0xff6646, 0x5df5ff, 0xe085ff, 0xffdc60]
function discard(m) {
  m.removeFromParent()
  m.traverse((n) => {
    if (
      n.geometry?.userData.unique ||
      n.isTubeGeometry ||
      n.geometry?.type === 'TubeGeometry' ||
      n.geometry?.type === 'BufferGeometry'
    )
      n.geometry?.dispose()
    if (n.material?.map && !n.isSprite) n.material.map.dispose()
    if (n.material?.vertexColors || n.material?.isMeshBasicMaterial || n.isSprite) n.material.dispose()
  })
}
function line(scene, c, points) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(points * 3), 3))
  const l = new T.Line(g, new T.LineBasicMaterial({ color: c }))
  l.frustumCulled = false
  scene.add(l)
  return l
}
export class View {
  constructor(container) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    container.appendChild(renderer.domElement)
    this.hands = new Hands()
    renderer.autoClear = false
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(0xffdfad)
    scene.fog = new T.FogExp2(0xffdcb9, 0.031)
    this.camera = new T.PerspectiveCamera(58, 1, 0.042, 68)
    const sun = (this.sun = new T.DirectionalLight(0xffebcb, 2.12))
    sun.position.set(14, 28, -8)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 0.1, far: 72 })
    sun.shadow.normalBias = 0.024
    sun.shadow.bias = -0.0003
    sun.shadow.radius = 3
    this.sky = new T.HemisphereLight(0xfff9f0, 0xffcaab, 1.59)
    this.fill = new T.DirectionalLight(0xb3e3ff, 0.64)
    this.fill.position.set(-5, 4, 8)
    this.magic = new T.PointLight(0x71ffbb, 5, 4, 1.65)
    this.local = new T.PointLight(0xffe2c3, 1.35, 5)
    scene.add(sun, this.sky, this.fill, this.magic, this.local)
    this.room = enclosure(scene)
    this.nodes = new Map()
    this.effects = []
    this.lines = new Map()
    this.blob = bitmap(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, '#140d25be')
      g.addColorStop(0.56, '#24142172')
      g.addColorStop(1, '#24142100')
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
    })
    this.outline = new T.BoxHelper(new T.Mesh(new T.BoxGeometry(1, 1, 1)), 0xffe65b)
    this.outline.matrixAutoUpdate = true
    this.outline.geometry.computeBoundingSphere()
    this.outline.material.transparent = true
    this.outline.material.opacity = 0.38
    scene.add(this.outline)
    this.sparks = group(scene)
    for (let i = 0; i < 5; i++)
      box(this.sparks, light(i % 2 ? 0x8cffe1 : 0xffffb2), 0, 0, 0, 0.045, 0.045, 0.045)
  }
  resize(opts) {
    this.firstPerson = opts.firstPerson
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, opts.hd ? 1.65 : 1))
    this.renderer.setSize(innerWidth, innerHeight)
    this.renderer.shadowMap.enabled = opts.hd
    this.camera.aspect = innerWidth / innerHeight
    this.camera.fov = this.firstPerson ? (this.camera.aspect < 1 ? 86 : 72) : this.camera.aspect < 1 ? 73 : 58
    this.camera.updateProjectionMatrix()
  }
  event(e) {
    if (e.type === 'pick' || e.type === 'throw') this.hands.kick = 1
    if (!['win', 'break', 'spring', 'poof', 'boom', 'spark', 'coin'].includes(e.type)) return
    for (let i = 0; i < (e.type === 'boom' ? 44 : e.type === 'spark' ? 7 : 23); i++) {
      const c = e.type === 'boom' ? [0xff5946, 0xffa900, 0x433339] : [0xffcb30, 0x66ffcd, 0xff879d, 0x79ebff]
      const m = box(this.scene, light(c[i % c.length]), e.x, e.y + 0.25, e.z, 0.087, 0.103, 0.051)
      const v = vec(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(
        e.type === 'boom' ? 12 : 5,
      )
      this.effects.push({ m, v, life: 0.42 + Math.random() * 0.41 })
    }
  }
  reset() {
    for (const { m, shadow, label } of this.nodes.values()) {
      discard(m)
      shadow.removeFromParent()
      shadow.material.dispose()
      if (label) discard(label)
    }
    this.nodes.clear()
    for (const { m } of this.effects) discard(m)
    this.effects = []
    this.anchor = null
  }
  draw(state, me, aim, target, dt, guest) {
    const { camera, scene, nodes } = this,
      t = performance.now() / 1000,
      bright = state.light,
      alpha = 1 - Math.exp(-dt * (guest ? 27 : 38))
    const ids = new Set(state.objects.map((o) => o.id)),
      active = new Set()
    for (const [id, n] of nodes)
      if (!ids.has(id)) {
        discard(n.m)
        n.shadow.removeFromParent()
        n.shadow.material.dispose()
        if (n.label) discard(n.label)
        nodes.delete(id)
      }
    this.sky.intensity = bright ? 1.16 : 0.34
    this.sun.intensity = bright ? 2.17 : 0.085
    this.sky.color.set(bright ? 0xe4edff : 0x7d90fd)
    this.fill.intensity = bright ? 0.66 : 0.23
    scene.fog.color.set(bright ? 0xffdfb8 : 0x1e2356)
    scene.background.copy(scene.fog.color)
    this.room(t, state.wheelAngle)
    let selected
    for (const o of state.objects) {
      const rat = o.kind === 'rat',
        mine = o.id === me.id,
        baseSize = o.kind === 'artifact' ? specimenScale(o.seed) : 1,
        r = (radii[o.kind] || 0.52) * baseSize
      const pos = vec(o.x, o.y, o.z)
      if (!nodes.has(o.id)) {
        const m = prop(o)
        scene.add(m)
        m.position.copy(pos)
        const shadow = plane(scene, this.blob, 0, 0.026, 0, 1, 1)
        shadow.rotation.x = -Math.PI / 2
        const label = rat && !mine ? sign(scene, o.name, '#fff8cd', 0, 0, 0, 2.22, 0.53) : null
        nodes.set(o.id, { m, shadow, label })
      }
      const { m, shadow, label } = nodes.get(o.id)
      m.position.lerp(pos, m.position.distanceTo(pos) > 4 ? 1 : alpha)
      if (rat) m.rotation.y = mine ? aim.yaw : o.yaw
      else {
        m.quaternion.slerp(new T.Quaternion().fromArray(o.q).normalize(), alpha)
        m.scale.set(o.scale, o.scale * o.tall, o.scale).multiplyScalar(baseSize)
      }
      m.userData.pose?.(o, t)
      let ground = 0
      for (const [x, y, z, w, h, d, rot, k] of blocks) {
        if (Math.abs(x - o.x) > w / 2 || Math.abs(z - o.z) > d / 2) continue
        const top = y + h / 2 - Math.tan(rot) * (o.z - z)
        if (top < o.y + 0.03) ground = Math.max(top, ground)
      }
      shadow.position.set(m.position.x, ground + 0.026, m.position.z)
      shadow.scale.setScalar(2.85 * r * o.scale)
      shadow.material.opacity = 0.68 / Math.max(1, (o.y - ground) * 1.4)
      if (label) {
        label.position.copy(m.position)
        label.position.y += 2.13
        label.quaternion.copy(camera.quaternion)
      }
      if (target?.id === o.id) selected = m
    }
    const player = nodes.get(me.id).m
    const focus = selected || nodes.get(state.objects.find((o) => o.kind === 'artifact')?.id)?.m
    this.sparks.visible = !!focus && (!selected || target?.kind === 'artifact')
    this.magic.visible = !!focus
    if (focus) {
      this.sparks.position.copy(focus.position)
      this.magic.position.copy(focus.position)
      this.magic.position.y += 0.85
      this.magic.color.set(beams[me.beam ? me.tool : 0] || 0xffffff)
      if (!me.beam) this.magic.color.set(0x51ffb9)
      this.magic.intensity = target?.kind === 'artifact' ? 3.2 : 1
      this.sparks.children.forEach((m, i) => {
        m.position.set(
          Math.sin(t + i * 5) * 0.78,
          ((t * 0.6 + i * 0.37) % 1.88) - 0.7,
          Math.cos(t + i * 5) * 0.78,
        )
        m.rotation.set(t, i, t + i)
        m.scale.setScalar(0.066 * Math.abs(Math.sin(t * 2 + i)))
      })
    }
    this.local.position.copy(player.position)
    this.local.position.y += 2.73
    this.local.position.z += 0.76
    this.outline.visible = !!selected && target.kind !== 'rat' && !me.hold
    if (this.outline.visible) {
      this.outline.position.copy(selected.position)
      this.outline.quaternion.copy(selected.quaternion)
      const d = (radii[target.kind] || 0.55) * 2.12 * selected.scale.x
      this.outline.scale.set(d, (target.kind === 'spring' ? d * 0.33 : d) * target.tall, d)
    }
    for (const [a, b] of state.links) {
      if (!nodes.has(a) || !nodes.has(b)) continue
      const key = a + '-' + b
      active.add(key)
      if (!this.lines.has(key)) this.lines.set(key, line(scene, 0xffce43, 80))
      const l = this.lines.get(key),
        att = l.geometry.attributes.position
      const p = nodes.get(a).m.position,
        q = nodes.get(b).m.position
      const dir = q.clone().sub(p).normalize(),
        ortho = dir
          .clone()
          .cross(Math.abs(dir.y) > 0.95 ? vec(1, 0, 0) : vec(0, 1, 0))
          .normalize()
      const up = dir.clone().cross(ortho)
      for (let i = 0; i < 80; i++) {
        const v = p
          .clone()
          .lerp(q, i / 79)
          .addScaledVector(ortho, Math.sin(i) * 0.082)
          .addScaledVector(up, Math.cos(i) * 0.082)
        att.setXYZ(i, v.x, v.y, v.z)
      }
      att.needsUpdate = true
    }
    for (const o of state.objects)
      if (o.beam && nodes.has(o.beam)) {
        active.add(o.id)
        if (!this.lines.has(o.id)) this.lines.set(o.id, line(scene, beams[o.tool], 2))
        const l = this.lines.get(o.id)
        l.material.color.set(beams[o.tool])
        const { x, y, z } = nodes.get(o.beam).m.position
        const att = l.geometry.attributes.position
        att.setXYZ(0, o.x + 0.42 * Math.cos(o.yaw), o.y + 0.45, o.z - 0.42 * Math.sin(o.yaw))
        att.setXYZ(1, x, y, z)
        att.needsUpdate = true
      }
    for (const [id, l] of this.lines)
      if (!active.has(id)) {
        discard(l)
        this.lines.delete(id)
      }
    this.effects = this.effects.filter((e) => {
      e.v.y -= 12 * dt
      e.m.position.addScaledVector(e.v, dt)
      e.m.rotation.x += dt * 5
      if ((e.life -= dt) <= 0) {
        discard(e.m)
        return false
      }
      return true
    })
    if (this.firstPerson) {
      player.visible = false
      camera.position.copy(player.position)
      camera.position.y = Math.min(
        8.79,
        camera.position.y + 1.025 + Math.sin(t * 13) * Math.min(0.025, (me.walk || 0) * 0.004),
      )
      camera.rotation.set(aim.pitch, aim.yaw, 0, 'YXZ')
    } else {
      const ang = aim.pitch - 0.249
      const center = player.position.clone()
      center.y += 0.86
      const right = vec(Math.cos(aim.yaw), 0, -Math.sin(aim.yaw))
      const over = clamp(this.camera.aspect * 1.5, 0.47, 2.65)
      let offset = over
      const sideRay = new T.Ray(center, right)
      for (const b of bounds) {
        const p = sideRay.intersectBox(b, vec())
        if (p && !b.containsPoint(center)) offset = Math.min(offset, Math.max(0, p.distanceTo(center) - 0.08))
      }
      for (const [axis, limit] of [
        ['x', WIDTH - 0.46],
        ['z', DEPTH - 0.46],
      ]) {
        if (Math.abs(right[axis]) > 0.001)
          offset = Math.min(
            offset,
            Math.max(0, ((right[axis] > 0 ? limit : -limit) - center[axis]) / right[axis]),
          )
      }
      center.addScaledVector(right, offset)
      const dir = vec(Math.sin(aim.yaw) * Math.cos(ang), -Math.sin(ang), Math.cos(aim.yaw) * Math.cos(ang))
      let range = 4.87
      const ray = new T.Ray(center, dir)
      for (const b of bounds) {
        const p = ray.intersectBox(b, vec())
        if (p && !b.containsPoint(center)) range = Math.min(range, p.distanceTo(center))
      }
      for (const [axis, limit] of [
        ['x', WIDTH - 0.28],
        ['z', DEPTH - 0.28],
        ['y', 8.8],
      ]) {
        if (Math.abs(dir[axis]) > 0.001) {
          const end = dir[axis] > 0 ? limit : axis === 'y' ? 0.25 : -limit
          range = Math.min(range, Math.max(0.13, (end - center[axis]) / dir[axis]))
        }
      }
      player.visible = range > 1.23
      camera.position.copy(center).addScaledVector(dir, range)
      const shoulder = clamp(range / 4.87, 0.18, 1)
      const targetPoint = center
        .clone()
        .addScaledVector(dir, -2.17)
        .addScaledVector(right, (-(over - 0.56) * shoulder * offset) / over)
      targetPoint.y += 0.3
      if (range <= 1.23) {
        camera.position.copy(player.position)
        camera.position.y += 0.99
        targetPoint.copy(camera.position).sub(dir)
      }
      camera.lookAt(targetPoint)
    }
    this.renderer.clear()
    this.renderer.render(scene, camera)
    if (this.firstPerson && (me.hold || aim.tool))
      this.hands.update(this.renderer, me, aim.tool, bright, t, dt)
  }
}
