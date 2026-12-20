import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, blocks, ring, colors, accents, specimen } from './lab.js'
export const ink = 0x283144,
  metal = 0x556176,
  silver = 0xb8cdd1,
  cream = 0xffedc6,
  yellow = 0xffbb28,
  red = 0xef5140,
  teal = 0x139698,
  mint = 0x50ffbf
export const light = (color, opacity = 1) =>
  new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  parent?.add(g)
  g.position.set(x, y, z)
  return g
}
const mats = new Map(),
  geos = new Map()
export function mat(c) {
  if (c?.isMaterial) return c
  if (!mats.has(c)) mats.set(c, new T.MeshPhongMaterial({ color: c, shininess: 18, specular: 0x151515 }))
  return mats.get(c)
}
function geo(key, make) {
  if (!geos.has(key)) geos.set(key, make())
  return geos.get(key)
}
export function mesh(g, geometry, c, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, mat(c))
  m.position.set(x, y, z)
  g.add(m)
  m.castShadow = m.receiveShadow = !m.material.isMeshBasicMaterial
  return m
}
export function box(g, c, x, y, z, w, h, d, r = 0) {
  const m = mesh(
    g,
    r
      ? geo([w, h, d, r].join('|'), () => new RoundedBoxGeometry(w, h, d, 1, r))
      : geo('b', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  )
  if (!r) m.scale.set(w, h, d)
  return m
}
export function oval(g, c, x, y, z, w, h = w, d = w) {
  const m = mesh(
    g,
    geo('s', () => new T.SphereGeometry(1, 20, 14)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function cyl(g, c, x, y, z, r, h, n = 24, rt = r) {
  const ratio = rt / r
  const m = mesh(
    g,
    geo('c' + n + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(r, h, r)
  return m
}
export function tor(g, c, x, y, z, r, t) {
  const m = mesh(
    g,
    geo('t' + t / r, () => new T.TorusGeometry(1, t / r, 8, 32)),
    c,
    x,
    y,
    z,
  )
  m.scale.setScalar(r)
  return m
}
export function rod(g, c, a, b, r, n = 10) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b)
  const m = cyl(g, c, ...A.clone().lerp(B, 0.5).toArray(), r, A.distanceTo(B), n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return m
}
export function tube(g, c, pts, r) {
  return mesh(
    g,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a))), 20, r, 8, false),
    c,
  )
}
export function bitmap(w, h, draw) {
  const can = document.createElement('canvas')
  can.width = w
  can.height = h
  draw(can.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(can)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
export function plane(g, map, x, y, z, w, h, lit = false) {
  const Material = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial
  const m = mesh(
    g,
    geo('plane', () => new T.PlaneGeometry()),
    new Material({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  )
  m.scale.set(w, h, 1)
  m.castShadow = false
  return m
}
export function sign(g, str, color, x, y, z, w, h) {
  const map = bitmap(512, 128, (ctx, W, H) => {
    ctx.font = '108px Lilita'
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(str, W / 2, H * 0.54, W * 0.95)
  })
  return plane(g, map, x, y, z, w, h)
}
// Batch stationary, solid-colored parts while keeping moving joints separate.
export function batch(g, shadows = true) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert(),
    parts = [],
    list = []
  g.traverse((m) => {
    if (!m.isMesh || !m.material.isMeshPhongMaterial || m.material.map || m.material.transparent) return
    const p = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    p.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    const n = p.attributes.position.count,
      a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) m.material.color.toArray(a, i * 3)
    p.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(p)
    list.push(m)
  })
  if (!list.length) return
  for (const m of list) m.removeFromParent()
  const merged = mesh(
    g,
    mergeGeometries(parts),
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x131313 }),
  )
  merged.geometry.userData.unique = true
  merged.castShadow = shadows
}
export function rat(o) {
  const fur = colors[o.fur],
    accent = accents[o.accent],
    pink = 0xff9b90,
    pale = 0xffe6bf,
    white = 0xfff6ea
  const root = group(),
    body = group(root, 0, -0.46),
    coat = group(body),
    head = group(body, 0, 1.36, -0.08)
  oval(coat, fur, 0, 0.46, 0, 0.36, 0.37, 0.35)
  cyl(coat, white, 0, 0.68, 0, 0.462, 0.67, 22, 0.315)
  oval(coat, white, 0, 0.94, 0, 0.37, 0.2, 0.325)
  tor(coat, accent, 0, 1.04, 0, 0.305, 0.08).rotation.x = Math.PI / 2
  box(coat, accent, 0, 0.85, -0.34, 0.16, 0.37, 0.045, 0.018)
  for (const s of [-1, 1]) {
    box(coat, 0xe2e5ed, 0.13 * s, 0.82, -0.359, 0.145, 0.36, 0.048, 0.02).rotation.z = s * -0.33
    oval(coat, metal, 0.054 * s, 0.585, -0.423, 0.025)
    box(coat, 0xe4e4e2, 0.245 * s, 0.495, 0.315, 0.182, 0.18, 0.065, 0.03).rotation.y = s * 0.54
  }
  // Embroidered flask on the back
  box(coat, teal, 0, 0.74, 0.397, 0.3, 0.32, 0.055, 0.027).rotation.x = 0.18
  cyl(coat, white, 0, 0.716, 0.439, 0.091, 0.125, 12, 0.034)
  box(coat, white, 0, 0.806, 0.43, 0.075, 0.085, 0.036)
  oval(head, fur, 0, 0.05, 0, 0.55, 0.49, 0.51)
  oval(head, pale, 0, -0.094, -0.32, 0.396, 0.277, 0.37)
  oval(head, pale, 0, -0.1, -0.56, 0.242, 0.16, 0.195)
  oval(head, 0x622e3b, 0, -0.225, -0.58, 0.132, 0.073, 0.07)
  box(head, white, 0, -0.225, -0.65, 0.108, 0.098, 0.046, 0.016)
  oval(head, 0xfa7581, 0, -0.046, -0.747, 0.106, 0.078, 0.071)
  oval(head, white, 0.022, -0.022, -0.807, 0.024, 0.016, 0.009)
  tor(head, ink, 0, 0.091, 0, 0.51, 0.06).rotation.x = Math.PI / 2
  const feet = [],
    arms = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.46, 0.375, 0.075)
    ear.rotation.z = s * -0.31
    ear.rotation.y = -s * 0.43
    oval(ear, fur, 0, 0, 0, 0.272, 0.31, 0.14)
    oval(ear, pink, 0, 0, -0.055, 0.221, 0.252, 0.119)
    oval(ear, 0xeb797c, 0, -0.025, -0.115, 0.132, 0.149, 0.062)
    const eye = group(head, s * 0.236, 0.122, -0.434)
    eye.rotation.y = -s * 0.36
    oval(eye, 0xfff7e3, 0, 0, 0, 0.205, 0.209, 0.139)
    oval(eye, 0x382636, -s * 0.013, -0.003, -0.1, 0.139, 0.158, 0.077)
    oval(eye, 0x111725, -s * 0.013, 0, -0.13, 0.108, 0.137, 0.064)
    oval(eye, light(0xffffff), 0.034, 0.048, -0.187, 0.039)
    tor(eye, ink, 0, 0, -0.04, 0.218, 0.056)
    tor(eye, 0xff832c, 0, 0, -0.094, 0.218, 0.044)
    tor(eye, metal, 0, 0, -0.11, 0.178, 0.019)
    box(head, 0xfc8537, 0.546 * s, 0.1, -0.09, 0.075, 0.161, 0.186, 0.032)
    for (let k = 0; k < 3; k++)
      rod(
        head,
        0x553943,
        [0.17 * s, -0.1 - k * 0.035, -0.64],
        [s * (0.62 - k * 0.032), -0.05 - k * 0.103, -0.68 + k * 0.08],
        0.008,
      )
    const foot = group(root, s * 0.22, -0.32, 0)
    feet.push(foot)
    oval(foot, pink, 0, 0, -0.095, 0.151, 0.113, 0.236)
    for (let i = -1; i <= 1; i++) oval(foot, pink, i * 0.082, -0.013, -0.253, 0.051, 0.073, 0.095)
    const arm = group(body, s * 0.352, 0.92, 0)
    arms.push(arm)
    oval(arm, white, s * 0.052, -0.14, 0, 0.135, 0.231, 0.149)
    cyl(arm, 0xd7d5e2, s * 0.057, -0.29, 0, 0.139, 0.09)
    oval(arm, pink, s * 0.067, -0.405, -0.01, 0.108, 0.134, 0.111)
    oval(arm, pink, s * 0.018, -0.38, -0.09, 0.059, 0.075, 0.063)
    batch(foot)
    batch(arm)
  }
  box(head, ink, 0, 0.126, -0.55, 0.143, 0.073, 0.058, 0.02)
  for (let i = 0; i < 3; i++)
    oval(head, fur, i * 0.079 - 0.093, 0.499, i * 0.04 - 0.08, 0.074, 0.157 - i * 0.026, 0.087).rotation.z =
      -0.48
  batch(coat)
  batch(head)
  const tail = group(body, 0, 0.386, 0.31)
  tube(
    tail,
    pink,
    [
      [0, 0, 0],
      [0.08, -0.185, 0.27],
      [0.32, -0.307, 0.61],
      [0.51, -0.29, 0.91],
      [0.48, -0.183, 1.14],
      [0.35, -0.097, 1.28],
    ],
    0.046,
  )
  oval(tail, pink, 0.35, -0.097, 1.28, 0.047)
  const jet = group(body, 0, 0.79, 0.457)
  for (const s of [-1, 1]) {
    cyl(jet, red, 0.165 * s, 0, 0, 0.138, 0.56)
    oval(jet, silver, 0.165 * s, 0.267, 0, 0.14)
    cyl(jet, metal, 0.165 * s, -0.289, 0, 0.16, 0.135, 14, 0.105)
  }
  box(jet, ink, 0, 0, 0.106, 0.36, 0.29, 0.131, 0.05)
  batch(jet)
  root.userData.pose = (o, time) => {
    const power = Math.min(1, o.walk / 4) || 0,
      step = Math.sin(time * 13)
    body.position.y = -0.46 + Math.abs(step) * power * 0.066 + Math.sin(time * 3) * 0.015
    body.rotation.x = -power * 0.16
    head.rotation.x = o.pitch * 0.5 + power * 0.16 + 0.05
    head.rotation.z = 0.042 * Math.sin(time * 2)
    tail.rotation.y = Math.sin(time * 4) * 0.42
    tail.rotation.x = o.air ? -0.32 : 0
    feet.forEach((f, i) => {
      const dir = i === 0 ? 1 : -1
      f.position.z = dir * power * step * 0.21
      f.position.y = -0.336 + Math.max(0, dir * power * Math.cos(time * 13)) * 0.17
      arms[i].rotation.x = o.hold || o.beam ? 1.56 + o.pitch : o.air ? 1.1 : dir * step * power * 0.61 + 0.18
      arms[i].rotation.z = o.air ? -0.71 * dir : 0
    })
    jet.visible = o.jet > 0
  }
  return root
}
export function artifact(o) {
  const root = group(),
    s = specimen(o.seed),
    rng = random(o.seed),
    h = s.hue
  const c = new T.Color().setHSL(h / 360, 0.83, 0.48, T.SRGBColorSpace)
  const trim = new T.Color().setHSL(s.trim / 360, 0.88, 0.62, T.SRGBColorSpace)
  const stone = new T.MeshPhongMaterial({
    color: c,
    emissive: c,
    emissiveIntensity: 0.3,
    flatShading: true,
    shininess: 80,
  })
  const line = light(0xeaffef),
    band = mat(trim)
  let core
  switch (s.shape) {
    case 0:
      core = box(root, stone, 0, 0, 0, 0.99, 0.99, 0.99, 0.08)
      break
    case 1:
      core = mesh(root, new T.DodecahedronGeometry(0.64), stone)
      break
    case 2:
      core = mesh(root, new T.IcosahedronGeometry(0.608, 1), stone)
      break
    case 3:
      core = cyl(root, stone, 0, 0, 0, 0.59, 1, 6, 0.43)
      break
    case 4:
      core = mesh(root, new T.OctahedronGeometry(0.683), stone)
      break
    case 5:
      core = tor(root, stone, 0, 0, 0, 0.365, 0.218)
      break
    case 6:
      core = box(root, stone, 0, 0, 0, 0.94, 0.96, 0.94, 0.31)
      break
  }
  if (s.shape === 0) {
    for (let i = 0; i < 6; i++) {
      const f = group(root)
      if (i < 4) f.rotation.y = (i * Math.PI) / 2
      else f.rotation.x = (i - 4.5) * Math.PI
      box(f, line, 0, 0, 0.505, 0.113, 0.113, 0.018).rotation.z = Math.PI / 4
      for (let j = 0; j < 4; j++) {
        const k = group(f)
        k.rotation.z = (j * Math.PI) / 2
        box(k, line, 0, 0.197, 0.502, 0.429, 0.04, 0.014).rotation.z = 0
        box(k, line, 0.316, 0.38, 0.502, 0.15, 0.026, 0.012)
        box(k, line, 0.38, 0.316, 0.502, 0.026, 0.15, 0.012)
      }
      f.children[0].rotation.z = 0
      for (const k of f.children.slice(1)) {
        k.rotation.z += Math.PI / 4
        for (const m of k.children.slice(1)) {
          const { x, y } = m.position
          m.position.set((x + y) * 0.707, (y - x) * 0.707, 0.502)
          m.rotation.z -= Math.PI / 4
        }
      }
    }
  }
  if (s.style) {
    const n = 3 + Math.floor(rng() * 6)
    const halo = group(root)
    halo.rotation.set(rng() * 1.2, rng() * 1.9, rng() * 3)
    for (let j = 0; j < n; j++) {
      const k = group(halo)
      k.rotation.z = (j * Math.PI * 2) / n
      if (s.style % 2) cyl(k, band, 0, 0.554, 0, 0.127, 0.267, 5, 0.022)
      else box(k, band, 0, 0.53, 0, 0.196, 0.163, 0.178, 0.034)
      oval(k, line, 0, 0.658, 0, 0.046)
    }
    tor(halo, s.style % 3 === 0 ? band : line, 0, 0, 0, 0.59, 0.023)
    if (s.style > 2) tor(halo, band, 0, 0, 0, 0.59, 0.038).rotation.x = 1.57
  }
  const aura = glow(root, c, 2.6)
  root.userData.pose = (v, time) => {
    const has = (e) => v.fx.includes(e),
      lit = has('glow') || v.uv || !v.seed
    if (has('rainbow')) stone.color.setHSL(time % 1, 0.92, 0.57)
    else stone.color.copy(c)
    if (v.temp > 35) stone.color.lerp(new T.Color(0xff4215), Math.min(1, (v.temp - 35) / 52))
    if (v.temp < 10) stone.color.lerp(new T.Color(0x56cbff), Math.min(1, (10 - v.temp) / 40))
    stone.emissive.copy(stone.color)
    stone.emissiveIntensity = lit ? 0.42 + Math.sin(time * 3) * 0.15 : 0.13
    aura.material.color.copy(stone.color)
    aura.material.opacity = lit ? 0.43 : 0.1
    stone.transparent = has('invisible') || has('phase')
    stone.opacity = has('invisible') ? 0.09 : has('phase') ? 0.38 : 1
    line.opacity = has('invisible') ? 0.18 : 1
    line.transparent = has('invisible')
  }
  return root
}
let gradient
export function glow(g, color, size) {
  gradient ??= bitmap(128, 128, (ctx) => {
    const c = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    c.addColorStop(0, 'white')
    c.addColorStop(0.48, '#ffffff50')
    c.addColorStop(1, '#ffffff00')
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 128, 128)
  })
  const m = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map: gradient,
      blending: T.AdditiveBlending,
      opacity: 0.4,
      depthWrite: false,
    }),
  )
  m.scale.set(size, size, 1)
  g.add(m)
  return m
}
export function prop(o) {
  if (o.kind === 'rat') return rat(o)
  if (o.kind === 'artifact') return artifact(o)
  const g = group(),
    base = group(g)
  let move, led
  switch (o.kind) {
    case 'ball': {
      oval(base, 0xf77c1d, 0, 0, 0, 0.463)
      for (let i = 0; i < 3; i++) tor(base, ink, 0, 0, 0, 0.462, 0.013).rotation.y = (i * Math.PI) / 3
      tor(base, ink, 0, 0, 0, 0.462, 0.014).rotation.x = Math.PI / 2
      break
    }
    case 'box':
    case 'red': {
      const c = o.kind === 'red' ? red : 0xf4bd72
      box(base, c, 0, 0, 0, 1.2, 1.2, 1.2, 0.073)
      for (let i = 0; i < 6; i++) {
        const f = group(base)
        if (i < 4) f.rotation.y = (i * Math.PI) / 2
        else f.rotation.x = (i - 4.5) * Math.PI
        box(f, o.kind === 'red' ? 0xb72e32 : 0xc28549, 0, 0, 0.6, 1.01, 1.01, 0.02, 0.01)
        for (const s of [-1, 1]) box(f, c, 0, 0, 0.618, 1.28, 0.137, 0.026).rotation.z = (s * Math.PI) / 4
      }
      break
    }
    case 'spring':
      box(base, metal, 0, -0.163, 0, 1.8, 0.128, 1.8, 0.048)
      for (const i of [-1, 0, 1]) tor(base, silver, 0, i * 0.094, 0, 0.65, 0.046).rotation.x = Math.PI / 2
      box(base, red, 0, 0.125, 0, 1.8, 0.17, 1.8, 0.063)
      for (let j = 0; j < 2; j++)
        for (const s of [-1, 1])
          box(base, cream, 0.22 * s, 0.215, j * 0.49 - 0.28, 0.62, 0.02, 0.17).rotation.y = s * -0.61
      break
    case 'balloon':
      oval(base, 0xff4a72, 0, 0.04, 0, 0.527, 0.624, 0.527)
      cyl(base, red, 0, -0.612, 0, 0.093, 0.15, 8, 0.033)
      tube(
        base,
        cream,
        [
          [0, -0.66, 0],
          [0.08, -1, 0],
          [-0.1, -1.34, 0],
          [0, -1.7, 0],
        ],
        0.012,
      )
      break
    case 'gravity':
      cyl(base, 0x736ed2, 0, 0, 0, 0.54, 0.98, 10)
      for (const i of [-1, 1]) {
        cyl(base, ink, 0, i * 0.418, 0, 0.57, 0.166, 12)
        cyl(base, silver, 0, i * 0.51, 0, 0.44, 0.07, 12)
        cyl(base, light(0xff84fa), 0, i * 0.289, 0, 0.547, 0.048, 12)
      }
      sign(base, '0 G', '#ffffff', 0, 0, 0.55, 0.99, 0.48)
      move = oval(
        g,
        new T.MeshBasicMaterial({
          color: 0xc297ff,
          transparent: true,
          opacity: 0.09,
          depthWrite: false,
          side: T.DoubleSide,
        }),
        0,
        0,
        0,
        3.3,
      )
      break
    case 'bomb':
      cyl(base, red, 0, 0, 0, 0.58, 1.05, 14)
      for (let i of [-1, 1]) cyl(base, ink, 0, i * 0.42, 0, 0.609, 0.15, 14)
      sign(base, 'TNT', '#ffed9b', 0, 0, 0.594, 1.03, 0.54)
      tube(
        base,
        ink,
        [
          [0, 0.51, 0],
          [0.036, 0.8, 0],
          [0.28, 0.85, 0],
        ],
        0.04,
      )
      move = oval(g, light(0xffb200), 0.28, 0.85, 0, 0.113)
      break
    case 'anvil':
      box(base, metal, 0, 0, 0, 1.58, 1.58, 1.58, 0.135)
      box(base, ink, 0, 0, 0.79, 1.37, 1.37, 0.08, 0.037)
      box(base, metal, 0, 0, 0.824, 1.23, 1.23, 0.08, 0.039)
      tor(base, silver, 0, 0, 0.96, 0.33, 0.049)
      for (let i = 0; i < 3; i++)
        box(base, silver, 0, 0, 0.96, 0.65, 0.057, 0.06).rotation.z = (i * Math.PI) / 3
      oval(base, yellow, 0, 0, 0.938, 0.093)
      break
    case 'fan':
      box(base, teal, 0, 0, 0, 1.46, 1.41, 0.798, 0.21)
      cyl(base, ink, 0, 0, 0.35, 0.636, 0.14).rotation.x = Math.PI / 2
      move = group(g, 0, 0, 0.44)
      for (let i = 0; i < 4; i++) {
        const k = group(move)
        k.rotation.z = (i * Math.PI) / 2
        oval(k, yellow, 0, 0.29, 0, 0.136, 0.277, 0.049).rotation.z = 0.43
      }
      batch(move)
      for (let i = 1; i <= 4; i++) tor(base, silver, 0, 0, 0.508, 0.153 * i, 0.018)
      oval(base, red, 0, 0, 0.511, 0.135, 0.135, 0.064)
      break
  }
  if (['spring', 'fan', 'gravity'].includes(o.kind)) {
    led = oval(
      g,
      light(mint),
      0,
      o.kind === 'spring' ? 0.22 : o.kind === 'fan' ? 0.715 : 0.562,
      0,
      0.084,
      0.04,
      0.084,
    )
  }
  batch(base)
  g.userData.pose = (v, t) => {
    if (led) led.material.color.set(v.on ? mint : ink)
    if (v.kind === 'fan') {
      if (v.on) move.rotation.z = t * 13
    } else if (move) move.visible = v.kind === 'bomb' ? v.fuse > 0 : v.on && !v.owner
  }
  return g
}
