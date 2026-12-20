import * as T from 'three'
import {
  batch,
  box,
  cyl,
  group,
  ink,
  light,
  metal,
  mint,
  oval,
  rod,
  silver,
  teal,
  tor,
  yellow,
} from './models.js'

// A separate camera keeps the sleeves out of the walls when looking down or
// pressing against a machine. Units here are relative to the wrist.
const skin = 0xff9a8c,
  nail = 0xffd1be,
  cotton = 0xfff8e6
function paw(parent, s) {
  const wrist = group(parent)
  const sleeve = group(wrist)
  rod(sleeve, cotton, [0, 0.015, 0.01], [0.14 * s, -0.174, 0.47], 0.129, 20)
  cyl(sleeve, 0xbac5ce, 0, 0, 0.015, 0.137, 0.077).rotation.x = Math.PI / 2
  cyl(sleeve, cotton, 0, 0, 0.018, 0.146, 0.066).rotation.x = Math.PI / 2
  tor(sleeve, 0xdfe1de, 0, 0, -0.016, 0.13, 0.014)
  cyl(sleeve, teal, 0, 0, -0.025, 0.117, 0.062).rotation.x = Math.PI / 2
  tor(sleeve, 0x15515f, 0, 0, -0.055, 0.106, 0.011)
  oval(sleeve, yellow, -s * 0.032, 0.109, -0.038, 0.028, 0.01, 0.021)
  oval(sleeve, skin, 0, 0, -0.098, 0.108, 0.078, 0.112)
  const fingers = []
  for (let i = 0; i < 4; i++) {
    const finger = group(wrist, s * (i - 1.5) * 0.047, 0, -0.167 + Math.abs(i - 1.5) * 0.012)
    const length = [0.068, 0.079, 0.071, 0.058][i]
    oval(finger, skin, 0, 0, -length * 0.58, 0.028, 0.035, length)
    oval(finger, skin, 0, 0.011, -length * 1.35, 0.027, 0.03, 0.038)
    oval(finger, nail, 0, 0.031, -length * 1.53, 0.019, 0.009, 0.02)
    finger.rotation.y = s * (1.5 - i) * 0.125
    batch(finger)
    fingers.push(finger)
  }
  const thumb = group(wrist, -s * 0.069, 0.03, -0.1)
  oval(thumb, skin, 0, 0.052, -0.02, 0.042, 0.072, 0.047)
  oval(thumb, nail, -s * 0.003, 0.107, -0.017, 0.022, 0.02, 0.021)
  batch(thumb)
  batch(sleeve)
  return { wrist, thumb, fingers }
}
const paints = [null, 0xff5c33, 0x58cafa, 0xaf74fe, 0xffbf16]
function instrument(root, type) {
  const gun = group(root)
  const c = paints[type]
  const barrel = (color, z, r, h, n = 20) => {
    const m = cyl(gun, color, 0, 0, z, r, h, n)
    m.rotation.x = Math.PI / 2
    return m
  }
  box(gun, ink, 0, -0.126, -0.033, 0.103, 0.269, 0.118, 0.028).rotation.x = -0.16
  box(gun, c, 0, -0.16, -0.03, 0.113, 0.132, 0.105, 0.024)
  box(gun, metal, 0, -0.07, -0.111, 0.038, 0.07, 0.04, 0.01)
  barrel(ink, 0.017, 0.127, 0.214, 16)
  barrel(c, -0.053, 0.135, 0.215)
  barrel(silver, -0.154, 0.139, 0.032)
  barrel(0x273342, -0.233, 0.085, 0.154)
  barrel(c, -0.342, 0.105, 0.069)
  barrel(ink, -0.374, 0.093, 0.042)
  barrel(light(c), -0.399, 0.063, 0.008)
  for (let i = 0; i < 5; i++)
    tor(gun, type === 4 ? yellow : c, 0, 0, -0.175 - i * 0.028, type === 4 ? 0.117 : 0.088, 0.009)
  barrel(silver, 0.125, 0.11, 0.047)
  barrel(ink, 0.151, 0.096, 0.016)
  barrel(0x164855, 0.161, 0.078, 0.009)
  // Little analog dial facing the player.
  for (let j = 0; j < 9; j++) {
    const dial = group(gun, 0, 0, 0.167)
    dial.rotation.z = (j - 4) * 0.46
    box(dial, j > 6 ? 0xff5636 : cotton, 0, 0.063, 0, 0.007, 0.016, 0.006)
  }
  const needle = group(gun, 0, 0, 0.17)
  box(needle, light(yellow), 0, 0.026, 0, 0.008, 0.059, 0.005)
  oval(needle, light(mint), 0, 0, 0.002, 0.013)
  for (const s of [-1, 1]) {
    box(gun, ink, s * 0.121, 0, -0.025, 0.039, 0.069, 0.155, 0.011)
    box(gun, light(c), s * 0.142, 0, -0.025, 0.008, 0.044, 0.117)
    rod(gun, silver, [s * 0.05, 0.072, -0.06], [s * 0.05, 0.148, -0.06], 0.013)
  }
  box(gun, ink, 0, 0.15, -0.06, 0.139, 0.04, 0.054, 0.011)
  oval(gun, light(c), 0, 0.174, -0.063, 0.024, 0.023, 0.036)
  return { gun, needle }
}
export class Hands {
  constructor() {
    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(60, 1, 0.015, 4)
    const key = new T.DirectionalLight(0xffedd4, 2.05)
    key.position.set(-3, 6, 3)
    const rim = new T.DirectionalLight(0xffcb80, 1.9)
    rim.position.set(1, 3, -4)
    this.ambient = new T.HemisphereLight(0xe1f2ff, 0xf9c5cf, 1.6)
    this.scene.add(this.ambient, key, rim)
    this.arms = [paw(this.scene, -1), paw(this.scene, 1)]
    this.rack = [null, 1, 2, 3, 4].map((t) => (t ? instrument(this.scene, t) : null))
    this.ready = 0
    this.kick = 0
    this.swing = 0
  }
  update(renderer, me, tool, lit, time, dt) {
    const cam = this.camera
    cam.aspect = renderer.domElement.width / renderer.domElement.height
    cam.updateProjectionMatrix()
    const wield = !!tool,
      hold = !!me.hold && tool === 0
    const reach = Math.min(cam.aspect * 0.53, 0.88)
    this.ready += ((hold ? 1 : 0) - this.ready) * Math.min(1, dt * 14)
    this.swing += (Math.min(1, (me.walk || 0) / 5) - this.swing) * Math.min(1, dt * 13)
    this.kick = Math.max(0, this.kick - dt * 4)
    const aim = this.ready,
      bob = Math.sin(time * 12) * this.swing * 0.021
    this.ambient.intensity = lit ? 1.57 : 0.38
    this.arms.forEach(({ wrist, thumb, fingers }, i) => {
      const s = i ? 1 : -1,
        gun = i && wield
      const h = (0.55 - aim * 0.15) * reach
      const y = -0.332 + aim * 0.081 + bob * s + Math.sin(time * 2.5) * 0.009 + this.kick * 0.054
      wrist.position.set(
        s * (gun ? 0.41 * reach : h),
        y + (gun ? -0.086 : 0),
        -0.628 - aim * 0.148 - this.kick * 0.128,
      )
      wrist.rotation.set(
        gun ? 0.48 : 0.27 + aim * 0.12,
        s * (gun ? 0.26 : 0.45),
        -s * (gun ? 1.39 : 0.88 + aim * 0.41),
        'YXZ',
      )
      thumb.rotation.z = s * (gun ? -0.17 : 0.27)
      fingers.forEach(
        (f, j) =>
          (f.rotation.x = gun ? -1.19 : -0.51 + 0.44 * aim - 0.105 * j + Math.sin(time * 3 + j) * 0.076),
      )
    })
    for (let i = 1; i < this.rack.length; i++) {
      const { gun, needle } = this.rack[i]
      gun.visible = tool === i
      if (!gun.visible) continue
      gun.position.set(
        0.35 * reach,
        -0.211 + bob + Math.sin(time * 2.5) * 0.009,
        -0.785 + (me.beam ? 0.045 : 0),
      )
      gun.rotation.set(0.13, 0.26 * reach, -0.12)
      needle.rotation.z = me.beam ? -1.51 : Math.sin(time * 3) * 0.19 + 0.98
    }
    renderer.clearDepth()
    renderer.render(this.scene, cam)
  }
}
