// All dimensions in lab units. +Y is up and the dispenser is north (-Z).
export const WIDTH = 21,
  DEPTH = 17,
  ROOF = 9,
  MAX_ITEMS = 45
export const colors = ['#9c969e', '#c78952', '#6d7183', '#f0e1cc', '#d6a098', '#947ac7']
export const accents = ['#0fc6ac', '#ef634a', '#57a9ff', '#ac70fa', '#f7b52d', '#ff85a6']
export const tools = [
  ['Paws', 'hand', 'Throw'],
  ['Heat ray', 'hot', 'Heat'],
  ['Frost ray', 'cold', 'Chill'],
  ['UV lamp', 'bulb', 'Illuminate'],
  ['Spring', 'spring', 'Link'],
]
export const wheel = { x: -13, y: 3.3, z: -11, radius: 2.6, segments: 32 }
export function specimenScale(seed) {
  return seed === 0 ? 0.68 : 0.4 + 0.62 * random(seed ^ 0x51a77)() ** 1.55
}
export const stations = [
  { id: 'hatch', x: 0, z: -15.16, y: 1.3, label: 'Specimen chute', action: 'New artifact' },
  { id: 'shop', x: 10.8, z: -14.9, y: 1.25, label: 'Lab supplies', action: 'Shop' },
  { id: 'light', x: -4.2, z: -15.5, y: 1.2, label: 'Light switch', action: 'Toggle lights' },
]
// Center, size, rotation around X. Also used for camera obstruction.
export const blocks = [
  [0, 1.45, -15.83, 4, 2.9, 1.7, 0, 'hatch'],
  [10.8, 1.33, -15.5, 3.5, 2.66, 2.25, 0, 'shop'],
  [-4.2, 1, -16, 1.2, 2, 1.3, 0, 'light'],
  [wheel.x, 0.26, wheel.z, 5.7, 0.52, 2.1, 0, 'wheel'],
  [wheel.x, 0.38, wheel.z + 2.12, 2.25, 0.14, 2.86, 0.29, 'ramp'],
  [-16.9, 0.9, 7.6, 3.4, 1.8, 4, 0, 'crate'],
  [-16.9, 1.6, 11.4, 3.5, 3.2, 3.6, 0, 'crate'],
  [-13.7, 1.6, 12.4, 2.8, 3.2, 2.6, 0, 'crate'],
  [-13.7, 1.5, 8, 2.5, 0.24, 7, -0.465, 'ramp'],
  [14.6, 0.82, 13.4, 3.5, 1.64, 3.5, 0, 'crate'],
  [17.4, 1.68, 13.3, 2.05, 3.36, 3.35, 0, 'crate'],
  [11.1, 0.81, 14.2, 3.5, 1.62, 2.1, 0, 'crate'],
  [11.1, 0.69, 11.24, 2.38, 0.22, 4.1, -0.387, 'ramp'],
  [WIDTH - 0.45, 3.3, -1, 0.5, 2.2, 3.8, 0, 'basket'],
]
export const ring = [WIDTH - 1.75, 3, -1]
export const catalog = {
  artifact: ['Mystery artifact', 0, 'cube', 'Three quirks to discover.'],
  ball: ['Basketball', 8, 'ball', 'Shoot through the hoop for cheese!'],
  box: ['Block', 5, 'box', 'Stack it or build with springs.'],
  red: ['Red block', 5, 'box', 'A very red test subject.'],
  spring: ['Bounce pad', 20, 'spring', 'Launch anything that lands on it.'],
  fan: ['Turbo fan', 35, 'fan', 'Blasts air along the blades’ axis.'],
  gravity: ['Zero-G can', 50, 'orbit', 'Cancels gravity in a bubble.'],
  balloon: ['Balloon', 12, 'balloon', 'Link it to a block and switch on with F.'],
  bomb: ['Boom barrel', 24, 'bomb', 'Use F to light a three-second fuse.'],
  anvil: ['Safe', 18, 'weight', 'Too heavy to lift. Try dragging.'],
  clone: ['Replicator', 35, 'copy', 'Copy the artifact in your paws.'],
  jet: ['Jetpack', 75, 'rocket', 'Hold jump to fly. Lasts 45 flight seconds.'],
}
export const fixedKinds = ['spring', 'fan', 'gravity', 'balloon', 'bomb']
export const actions = {
  spring: 'Bounce',
  balloon: 'Lift',
  fan: 'Fan',
  gravity: 'Zero G',
  bomb: 'Light fuse',
}
export const masses = {
  artifact: 1.35,
  ball: 0.72,
  box: 2,
  red: 2,
  spring: 4.5,
  fan: 4,
  gravity: 3,
  balloon: 1.5,
  bomb: 3,
  anvil: 16,
}
export const radii = {
  artifact: 0.51,
  ball: 0.46,
  box: 0.6,
  red: 0.6,
  spring: 0.87,
  fan: 0.7,
  gravity: 0.52,
  balloon: 0.6,
  bomb: 0.53,
  anvil: 0.79,
}
export const conditions = {
  carried: 'Pick it up',
  impact: 'Throw it hard',
  still: 'Leave it still',
  hot: 'Heat it above 50°C',
  cold: 'Cool it below 0°C',
  lit: 'Shine UV on it',
  dark: 'Turn the lights off',
  high: 'Lift it above 3 m',
  near: 'Stand close',
  flipped: 'Turn it upside down',
  red: 'Bring a red block near',
  pair: 'Bring another artifact near',
  spring: 'Attach a spring',
  away: 'Back away 4 m',
  moving: 'Get it moving',
  bright: 'Expose it to light',
  touch: 'Touch another object',
  metal: 'Bring a safe near',
  glowing: 'Get near a glowing artifact',
  always: 'Watch it closely',
}
export const effects = {
  float: 'Floats',
  spin: 'Spins',
  glow: 'Glows',
  expand: 'Expands',
  shrink: 'Shrinks',
  stretch: 'Elongates',
  invisible: 'Fades away',
  pulse: 'Pulses',
  rainbow: 'Shifts color',
  attract: 'Pulls objects in',
  repel: 'Pushes objects away',
  bounce: 'Bounces',
  jump: 'Leaps',
  swap: 'Swaps with a neighbor',
  blink: 'Teleports',
  freeze: 'Freezes its neighbors',
  shock: 'Launches nearby rats',
  heat: 'Heats its neighbors',
  sticky: 'Sticks on contact',
  slow: 'Slows nearby objects',
  reverse: 'Reverses gravity',
  clone: 'Makes a twin',
  confetti: 'Shoots sparks',
  orbit: 'Whips objects around',
  phase: 'Passes through objects',
}
export const when = {
  carried: 'when held',
  impact: 'after impact',
  still: 'at rest',
  hot: 'above 50°C',
  cold: 'below 0°C',
  lit: 'under UV',
  dark: 'in darkness',
  high: 'above 3 m',
  near: 'near a rat',
  flipped: 'upside down',
  red: 'near red blocks',
  pair: 'near artifacts',
  spring: 'on a spring',
  away: 'away from rats',
  moving: 'in motion',
  bright: 'in light',
  touch: 'on contact',
  metal: 'near a safe',
  glowing: 'near a glowing artifact',
  always: 'constantly',
}
export function random(seed) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function specimen(seed) {
  if (seed === 0)
    return {
      name: 'Mint Cube',
      hue: 157,
      shape: 0,
      trim: 50,
      style: 0,
      rules: [
        ['carried', 'spin'],
        ['hot', 'expand'],
        ['impact', 'float'],
      ],
    }
  const rnd = random(seed),
    pick = (a) => a[Math.floor(rnd() * a.length)]
  const name =
    pick([
      'Gum',
      'Wobble',
      'Moon',
      'Pickle',
      'Nova',
      'Bubble',
      'Static',
      'Velvet',
      'Bean',
      'Prism',
      'Echo',
      'Jelly',
      'Cosmo',
      'Sugar',
      'Sour',
      'Polka',
    ]) +
    ' ' +
    pick([
      'Core',
      'Pebble',
      'Nugget',
      'Knot',
      'Shard',
      'Bud',
      'Bolt',
      'Pod',
      'Puff',
      'Chip',
      'Orb',
      'Egg',
      'Cube',
      'Chunk',
      'Doodle',
      'Spud',
    ])
  const hue = Math.floor(rnd() * 360),
    shape = Math.floor(rnd() * 7),
    trim = (hue + 45 + Math.floor(270 * rnd())) % 360,
    style = Math.floor(1 + rnd() * 6)
  const rules = []
  const add = (triggers, behaviors) => {
    const c = pick(triggers.filter((k) => !rules.some((r) => r[0] === k)))
    const e = pick(
      behaviors.filter(
        (k) =>
          !rules.some((r) => r[1] === k) &&
          !(c === 'carried' && ['bounce', 'sticky', 'jump', 'blink', 'swap', 'float', 'phase'].includes(k)) &&
          !(c === 'still' && ['jump', 'blink', 'swap'].includes(k)),
      ),
    )
    rules.push([c, e])
  }
  add(
    ['near', 'carried', 'moving', 'impact', 'still', 'always', 'bright'],
    ['spin', 'glow', 'float', 'rainbow', 'pulse', 'confetti', 'bounce', 'stretch'],
  )
  add(
    ['hot', 'cold', 'lit', 'impact', 'dark', 'flipped', 'high'],
    [
      'expand',
      'shrink',
      'stretch',
      'jump',
      'attract',
      'repel',
      'blink',
      'glow',
      'invisible',
      'sticky',
      'orbit',
      'phase',
      'float',
    ],
  )
  add(
    [
      'spring',
      'touch',
      'away',
      'pair',
      'metal',
      'red',
      'dark',
      'flipped',
      'high',
      'glowing',
      'impact',
      'cold',
      'lit',
      'hot',
    ],
    Object.keys(effects),
  )
  return { name, hue, shape, trim, style, rules }
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
export const cleanName = (n) =>
  String(n || '')
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .slice(0, 15) || 'Pip'
export function targetFor(p, objects, range = 3.65) {
  if (p.hold) return objects.find((o) => o.id === p.hold)
  let best,
    score = Infinity
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw)
  for (const o of [...objects, ...stations]) {
    if (o.id === p.id || o.owner || (o.kind === 'rat' && o.hold)) continue
    const dx = o.x - p.x,
      dz = o.z - p.z,
      d = Math.hypot(dx, dz),
      dy = o.y - p.y - 0.58
    const len = Math.hypot(d, dy)
    const forward = -(dx * sin + dz * cos)
    if (len > (o.kind ? range : 3.3) || (forward < d * 0.22 && d > 1.15)) continue
    const s =
      len * 0.44 +
      Math.abs(dx * cos - dz * sin) * 1.45 +
      Math.abs(dy - forward * Math.tan(p.pitch)) * 0.4 -
      (o.kind === 'rat' ? 0 : 0.32)
    if (s < score) {
      score = s
      best = o
    }
  }
  return best
}
