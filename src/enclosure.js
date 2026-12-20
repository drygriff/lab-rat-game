import * as T from 'three'
import { random, blocks, ring, WIDTH, DEPTH, wheel as drum } from './lab.js'
import {
  ink,
  metal,
  silver,
  cream,
  yellow,
  red,
  teal,
  mint,
  light,
  group,
  mesh,
  box,
  oval,
  cyl,
  tor,
  rod,
  tube,
  bitmap,
  plane,
  sign,
  batch,
  glow,
} from './models.js'
const blue = 0x29758b,
  cork = 0xb77142,
  tape = 0xf4bd65,
  chocolate = 0x663e38
function floor(scene, rng) {
  const tex = bitmap(2048, 2048, (c, w, h) => {
    c.fillStyle = '#8b5738'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) {
      const y = i * 128
      c.fillStyle = ['#e3a15e', '#d99456', '#edaa61', '#f5b975'][Math.floor(rng() * 4)]
      c.fillRect(0, y + 2, w, 124)
      const joint = rng() * w
      c.fillStyle = '#925735'
      c.fillRect(joint, y, 4, 128)
      for (let k = 0; k < 65; k++) {
        const ay = y + rng() * 121,
          x = rng() * w
        c.fillStyle = k % 2 ? '#fff0af35' : '#92451f24'
        c.beginPath()
        c.ellipse(x, ay, rng() * 178, rng() * 2, 0.001, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = '#854833'
      for (const s of [1, -1])
        for (const j of [23, 100]) {
          c.beginPath()
          c.arc(joint + 14 * s, y + j, 4, 0, Math.PI * 2)
          c.fill()
        }
    }
  })
  const wood = plane(scene, tex, 0, -0.012, 0, WIDTH * 2 + 1, DEPTH * 2 + 1, true)
  wood.rotation.x = -Math.PI / 2
  wood.material.transparent = false
  wood.material.depthWrite = true
  const map = bitmap(1536, 1152, (c, w, h) => {
    c.fillStyle = '#2c8b88'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#b2e5bd25'
    c.lineWidth = 2
    for (let i = 0; i <= 32; i++) {
      c.beginPath()
      c.moveTo(i * 48, 0)
      c.lineTo(i * 48, h)
      c.moveTo(0, i * 48)
      c.lineTo(w, i * 48)
      c.stroke()
    }
    c.strokeStyle = '#ceffe24a'
    c.lineWidth = 5
    c.strokeRect(28, 28, w - 56, h - 56)
    for (let i = 0; i < 126; i++) {
      c.beginPath()
      c.moveTo(i * 12, 8)
      c.lineTo(i * 12, i % 4 === 0 ? 26 : 16)
      c.stroke()
    }
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(w * 0.5, h * 0.5, 166 + i * 32, Math.PI * i * 0.47, Math.PI * (i * 0.47 + 1.37))
      c.stroke()
    }
    c.translate(w * 0.5, h * 0.5)
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3)
      c.beginPath()
      c.ellipse(0, 0, 128, 47, 0, 0, 2 * Math.PI)
      c.stroke()
    }
    c.fillStyle = '#ceffe298'
    c.beginPath()
    c.arc(0, 0, 18, 0, Math.PI * 2)
    c.fill()
  })
  const mat = plane(scene, map, 0, 0.009, 0.45, 11.5, 8.625, true)
  mat.rotation.x = -Math.PI / 2
  mat.material.transparent = false
  mat.material.depthWrite = true
  for (const s of [-1, 1])
    for (const j of [-1, 1])
      box(scene, 0xffd475, s * 5.55, 0.018, j * 4.1 + 0.45, 1.22, 0.018, 0.33).rotation.y = s * j * 0.79
}
function hatch(g) {
  const black = 0x17293a
  box(g, teal, 0, 1.47, -8.95, 4.3, 3.15, 1.77, 0.19)
  box(g, cream, 0, 2.84, -8.94, 4.5, 1.03, 1.95, 0.19)
  box(g, black, 0, 1.3, -8.03, 3.23, 2.4, 0.279, 0.12)
  for (let i = 0; i < 8; i++) box(g, metal, 0, 2.19 - i * 0.127, -7.885, 2.84, 0.08, 0.091)
  for (let i = 0; i < 2; i++)
    for (const s of [1, -1])
      box(g, light(mint), s * 0.282, 1.03 + i * 0.403, -7.824, 0.76, 0.118, 0.093).rotation.z = s * 0.55
  for (const s of [-1, 1]) {
    box(g, silver, s * 1.81, 1.23, -8, 0.275, 2.46, 0.41, 0.061)
    for (let i = 0; i < 4; i++) oval(g, metal, s * 1.81, 0.42 + i * 0.56, -7.79, 0.077, 0.08, 0.042)
    cyl(g, ink, s * 1.66, 3.4, -8.71, 0.24, 0.128)
    oval(g, light(s === 1 ? mint : red), s * 1.66, 3.53, -8.71, 0.169, 0.193, 0.17)
    cyl(g, cream, s * 1.72, 3.42, -8.7, 0.21, 0.05)
  }
  box(g, ink, 0, 2.84, -7.951, 3.79, 0.78, 0.096, 0.042)
  sign(g, 'SPECIMENS', '#81ffd4', 0, 2.846, -7.889, 3.66, 0.652)
  box(g, yellow, 0, 0.16, -7.97, 3.62, 0.318, 0.5, 0.044)
  for (let j = -4; j <= 4; j++) box(g, ink, j * 0.374, 0.16, -7.71, 0.188, 0.33, 0.04).rotation.z = -0.45
  const portal = glow(g, mint, 3.4)
  portal.position.set(0, 1.16, -7.5)
  for (const s of [-1, 1]) {
    tube(
      g,
      s === 1 ? yellow : red,
      [
        [s * 1.19, 2, -8.94],
        [s * 1.55, 4.18, -9.33],
        [s * 2.8, 4.89, -9.64],
        [s * 4.81, 4.35, -9.96],
        [s * 5.9, 7.1, -10.24],
        [s * 5.9, 11, -10.24],
      ],
      0.115,
    )
  }
  box(g, yellow, -4.2, 1.16, -9, 1.25, 2.32, 1.28, 0.125)
  box(g, ink, -4.2, 1.48, -8.35, 0.924, 1.06, 0.131, 0.065)
  const lever = box(g, cream, -4.2, 1.48, -8.21, 0.696, 0.761, 0.25, 0.08)
  lever.rotation.x = -0.26
  sign(g, 'LIGHTS', '#263344', -4.2, 0.641, -8.34, 1, 0.35)
}
function computer(g) {
  const pc = group(g, 6.8, 0, -8.47)
  box(pc, blue, 0, 0.54, 0, 3.49, 1.08, 2.23, 0.132)
  box(pc, cream, 0, 1.938, -0.216, 2.98, 2.18, 1.776, 0.23)
  box(pc, ink, -0.151, 1.964, 0.646, 2.33, 1.731, 0.274, 0.136)
  box(pc, 0x10504e, -0.151, 1.964, 0.772, 2.1, 1.505, 0.141, 0.066)
  sign(pc, 'SHOP', '#81ffa1', -0.151, 2.01, 0.871, 2.17, 0.84)
  sign(pc, '+  +  +', '#52e5aa', -0.151, 1.57, 0.869, 1.45, 0.276)
  const neon = glow(pc, mint, 2.3)
  neon.position.set(-0.15, 2, 0.9)
  box(pc, tape, 0, 1.152, 0.933, 2.764, 0.256, 0.945, 0.084)
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 10; i++)
      box(pc, i === 9 ? red : cream, i * 0.255 - 1.152, 1.311, 0.87 + 0.2 * k, 0.213, 0.12, 0.164, 0.016)
  for (let i = 0; i < 3; i++) oval(pc, [red, yellow, mint][i], 1.238, 1.447 + i * 0.31, 0.692, 0.103)
  box(pc, ink, 0, 0.57, 1.12, 2.399, 0.495, 0.052, 0.024)
  sign(pc, 'CHEESE CO.', '#ffdf7a', 0, 0.57, 1.16, 2.2, 0.477)
  tube(
    pc,
    ink,
    [
      [1, 0.54, 0],
      [2.2, 0.73, 0],
      [2.81, 0.16, 1],
      [3.5, 0.075, 2],
      [3.69, 0.087, 8],
    ],
    0.063,
  )
  // teetering over-sized pencils
  for (let j = 0; j < 3; j++) {
    const p = group(pc, 2.85, 2, 0.1 * j - 0.8)
    p.rotation.z = 0.26 * j - 0.33
    cyl(p, [red, teal, yellow][j], 0, 0, 0, 0.186, 5.7, 6)
    cyl(p, cream, 0, 3.13, 0, 0.187, 0.591, 6, 0.044)
    cyl(p, ink, 0, 3.46, 0, 0.055, 0.152, 6, 0)
  }
}
function cage(g, rng) {
  for (let side = 0; side < 4; side++) {
    const frame = group(g)
    frame.rotation.y = (side * Math.PI) / 2
    const d = side % 2 ? WIDTH : DEPTH,
      w = side % 2 ? DEPTH * 2 : WIDTH * 2
    box(frame, blue, 0, 0.67, -d - 0.25, w + 0.4, 1.36, 0.46, 0.08)
    box(frame, teal, 0, 1.13, -d - 0.198, w + 0.4, 0.34, 0.51, 0.048)
    for (const h of [1.31, 4.92, 8.91]) {
      box(frame, metal, 0, h, -d - 0.153, w + 0.26, 0.164, 0.227, 0.043)
      box(frame, silver, 0, h + 0.063, -d - 0.153, w + 0.26, 0.059, 0.256)
    }
    for (let i = 0; i <= w; i += 2) cyl(frame, metal, i - w / 2, 5, -d - 0.16, i % 6 ? 0.071 : 0.126, 8.6, 8)
    for (let j = 0; j < 2; j++) {
      box(frame, 0x436577, 0, 1.47 + j * 4, -d - 4, w + 8, 0.29, 4.6)
      for (let i = 0; i < 7; i++) {
        const bottle = group(frame, (i - 3) * 6.17 + rng() * 1.32, 1.6 + j * 4, -d - 3.82)
        const color = [0x59d6cf, 0x5991bd, 0xff8464, 0xe4ac61, 0xa483eb, 0x97dab8][Math.floor(rng() * 6)]
        const r = 0.72 + rng() * 0.52,
          h = rng() * 1.31 + 1.39
        cyl(bottle, color, 0, h / 2, 0, r, h, 12)
        cyl(bottle, color, 0, h + 0.22, 0, r, 0.45, 12, r * 0.55)
        cyl(bottle, cork, 0, h + 0.56, 0, r * 0.61, 0.3, 12)
        cyl(bottle, cream, 0, 0.87, 0, r * 1.008, 0.62, 12)
      }
    }
  }
  for (let i = 0; i < WIDTH; i++)
    cyl(g, metal, i * 2 - WIDTH + 1, 9.33, 0, 0.05, DEPTH * 2, 8).rotation.x = Math.PI / 2
  for (let i = 0; i < 40; i++) {
    const side = i % 4
    const p = group(g)
    p.rotation.y = (side * Math.PI) / 2
    box(
      p,
      i % 3 ? tape : cream,
      (rng() - 0.5) * (side % 2 ? DEPTH * 2 : WIDTH * 2),
      0.055,
      -(side % 2 ? WIDTH : DEPTH) + rng() * 1.25,
      0.12 + rng() * 0.33,
      0.058,
      0.18 + rng() * 0.31,
    ).rotation.set(rng() * 0.6, rng() * 3, rng() * 0.5)
  }
  // pinned research sketches and sticky notes
  const pin = group(g, 1.81, 6.18, -DEPTH - 0.37)
  pin.rotation.z = -0.033
  box(pin, chocolate, 0, 0, 0, 7.35, 3.52, 0.21)
  box(pin, cork, 0, 0, 0.167, 7.09, 3.23, 0.19)
  for (let i = 0; i < 7; i++) {
    const f = group(pin, ((i % 4) - 1.5) * 1.65 + (i > 3 ? 0.44 : 0), i < 4 ? 0.423 : -0.74, 0.32 + i * 0.018)
    f.rotation.z = rng() * 0.56 - 0.28
    box(f, [cream, 0x75d2ee, 0xffdb61, cream][i % 4], 0, 0, 0, 1.33, 1.55, 0.018)
    for (let j = 0; j < 3; j++)
      box(f, blue, -0.12, -0.25 - j * 0.124, 0.026, 0.65 + rng() * 0.34, 0.035, 0.02)
    tor(f, blue, 0, 0.202, 0.034, 0.264, 0.032)
    box(f, blue, 0, 0.202, 0.031, 0.763, 0.054, 0.032).rotation.z = 0.6 * i
    oval(f, i % 2 ? red : yellow, 0, 0.697, 0.065, 0.083)
  }
}

function wheel(scene, g) {
  const w = group(scene, drum.x, drum.y, drum.z)
  for (let i = 0; i < drum.segments; i++) {
    const p = group(w)
    p.rotation.z = (i * Math.PI * 2) / drum.segments
    box(p, i % 2 ? 0xfe8550 : 0xec6441, 0, drum.radius, 0, 0.49, 0.18, 1.58, 0.054)
    box(p, cream, 0, 2.51, 0, 0.133, 0.084, 1.41, 0.033)
  }
  for (const s of [-1, 1]) tor(w, red, 0, 0, s * 0.82, 2.616, 0.154)
  for (let i = 0; i < 3; i++)
    box(w, red, 0, 0, -0.77, 5.118, 0.267, 0.161, 0.064).rotation.z = (i * Math.PI) / 3
  cyl(w, yellow, 0, 0, -0.661, 0.43, 0.561).rotation.x = Math.PI / 2
  cyl(w, metal, 0, 0, -0.34, 0.261, 0.153, 6).rotation.x = Math.PI / 2
  cyl(w, 0xc9533a, 0, 0, -0.91, drum.radius, 0.08, 32).rotation.x = Math.PI / 2
  box(g, teal, drum.x, 0.26, drum.z, 5.7, 0.52, 2.1, 0.1)
  for (const s of [-1, 1])
    rod(g, blue, [drum.x, drum.y, drum.z - 1.2], [drum.x + s * 2.36, 0.49, drum.z - 1.2], 0.27)
  batch(w)
  return w
}
function obstacles(g) {
  for (const [x, y, z, w, h, d, r, k] of blocks) {
    if (k === 'crate') {
      box(g, 0xcb8446, x, y, z, w, h, d, 0.073)
      box(g, tape, x, y, z, w * 0.29, h + 0.02, d + 0.022)
      for (let j = 0; j < 4; j++) {
        const f = group(g, x, y, z)
        f.rotation.y = (j * Math.PI) / 2
        const a = j % 2 ? d : w,
          b = j % 2 ? w : d
        box(f, cream, a * 0.257, 0.035, b * 0.5 + 0.025, 0.727, 0.641, 0.013)
        for (const s of [-1, 1]) {
          box(f, chocolate, a * 0.257 + s * 0.131, 0.022, b * 0.5 + 0.036, 0.052, 0.336, 0.011)
          cyl(f, chocolate, a * 0.257 + s * 0.131, 0.216, b * 0.5 + 0.035, 0.087, 0.129, 3, 0)
        }
      }
    } else if (k === 'ramp') {
      const ramp = group(g, x, y, z)
      ramp.rotation.x = r
      box(ramp, 0xcf9249, 0, 0, 0, w, h, d, 0.045)
      for (let j = 0; j < d / 0.5; j++) box(ramp, tape, 0, h / 2, -d / 2 + 0.25 + j * 0.5, w, 0.057, 0.11)
      for (const s of [-1, 1]) box(ramp, red, s * (w / 2 - 0.12), h / 2, 0, 0.14, 0.065, d)
    }
  }
  const goal = group(g, WIDTH - 0.45, 3.3, -1)
  goal.rotation.y = -Math.PI / 2
  box(goal, red, 0, 0, 0, 3.8, 2.2, 0.42, 0.133)
  box(goal, cream, 0, 0, 0.22, 3.59, 1.989, 0.117, 0.05)
  box(goal, red, 0, -0.1, 0.288, 1.55, 1.056, 0.021)
  box(goal, cream, 0, -0.1, 0.31, 1.33, 0.856, 0.022)
  box(goal, red, 0, -0.31, 0.451, 0.519, 0.16, 0.489)
  tor(g, red, ...ring, 0.93, 0.083).rotation.x = Math.PI / 2
  for (let i = 0; i < 14; i++) {
    const pt = (a, y, r) => [ring[0] + Math.sin(a) * r, y, ring[2] + Math.cos(a) * r]
    for (const s of [-1, 1])
      rod(g, cream, pt((i * Math.PI) / 7, 3, 0.93), pt(((i + s * 1.5) * Math.PI) / 7, 2.01, 0.585), 0.022, 6)
  }
  tor(g, cream, ring[0], 2.01, -1, 0.585, 0.022).rotation.x = Math.PI / 2
  tor(g, cream, ring[0], 0.01, -1, 1.35, 0.043).rotation.x = Math.PI / 2
  // bottle clipped to the cage
  const feeder = group(g, -WIDTH + 0.14, 3.5, -0.3)
  cyl(feeder, 0x60c4e8, 0, 1.36, 0, 1.05, 4.81)
  cyl(feeder, 0x97eafb, 0, 3.036, 0, 1.071, 1.472)
  for (const h of [-1.034, 3.91]) cyl(feeder, red, 0, h, 0, 1.152, 0.392)
  for (let i = 0; i < 10; i++)
    box(feeder, cream, 1.054, -0.56 + i * 0.441, 0, 0.04, 0.071, i % 2 ? 0.33 : 0.735)
  rod(feeder, silver, [0, -1, 0], [1.68, -2.11, 0], 0.19)
  oval(feeder, metal, 1.71, -2.12, 0, 0.178)
}
export function enclosure(scene) {
  const rng = random(811)
  const g = group(scene),
    outer = group(scene)
  floor(g, rng)
  hatch(group(g, 0, 0, 10 - DEPTH))
  computer(group(g, 4, 0, 10 - DEPTH))
  cage(outer, rng)
  obstacles(g)
  const w = wheel(scene, g)
  batch(g)
  batch(outer, false)
  const points = new Float32Array(480)
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (rng() - 0.5) * 23
    points[i + 1] = rng() * 9
    points[i + 2] = (rng() - 0.5) * 19
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(points, 3))
  const dust = new T.Points(
    geom,
    new T.PointsMaterial({
      size: 0.034,
      color: 0xfff5cd,
      opacity: 0.62,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(dust)
  return (t, angle) => {
    w.rotation.z = angle || 0
    dust.position.y = Math.sin(t * 0.42) * 0.34
  }
}
