import { Lab } from './sim.js'
import { View } from './view.js'
import { Room, valid } from './net.js'
import { icon } from './icons.js'
import {
  colors,
  cleanName,
  tools,
  conditions,
  effects,
  when,
  actions,
  specimen,
  catalog,
  targetFor,
  clamp,
} from './lab.js'
const $ = (s) => document.querySelector(s)
const title = $('#title'),
  world = $('#world'),
  hud = $('#hud'),
  overlay = $('#overlay'),
  panel = $('#panel')
const touch = matchMedia('(pointer:coarse)').matches
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem('labrats.' + k))
  } catch {
    return null
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem('labrats.' + k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
const options = {
  sound: true,
  firstPerson: true,
  hd: !touch,
  sensitivity: 1,
  name: 'Pip',
  fur: 0,
  ...read('options'),
}
const profile = () => ({ name: cleanName(options.name), fur: options.fur })
let room,
  lab,
  view,
  state,
  me,
  screen = '',
  mode = '',
  myId = 'host',
  code = '',
  toastTimer,
  mutedSave = false
let aim,
  buttons = {},
  joy,
  drag,
  lockWanted = false,
  ignoreUnlock = 0,
  session = 0
let clock = performance.now(),
  lastHUD = 0,
  lastInput = 0,
  lastSave = 0,
  carry = 0,
  queue = []
const freshAim = () => ({ yaw: 0, pitch: -0.276, tool: 0, reach: 2.06, rx: 0, ry: 0 })
const clear = () => {
  buttons = {}
  joy = { x: 0, z: 0 }
  drag = null
  $('#stick div').style.transform = ''
}
clear()
aim = freshAim()
const set = (el, html) => {
  if (el._content !== html) {
    el.innerHTML = html
    el._content = html
  }
}
const btn = (key, label, ico = '', style = '') =>
  `<button class="${style}" data-do="${key}">${ico ? icon(ico) : ''}${label}</button>`
function note(msg) {
  const el = $('#toast')
  el.hidden = false
  el.textContent = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.hidden = true), 3000)
}
const sounds = {
  click: [520, 730],
  pick: [330, 580],
  jump: [265, 443],
  hit: [101],
  win: [480, 600, 720, 965],
  coin: [590, 880],
  switch: [270, 450],
  poof: [300, 140],
  spring: [220, 444, 660],
  throw: [342, 152],
  break: [144, 75, 42],
  boom: [86, 60, 37],
  spark: [680],
}
let audio
function play(name) {
  if (!options.sound || !sounds[name] || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
  sounds[name].forEach((f, i) => {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + i * 0.062
    osc.type = f < 125 ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(f, t)
    osc.frequency.exponentialRampToValueAtTime(f * (name === 'jump' ? 1.55 : 0.79), t + 0.092)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(name === 'hit' ? 0.045 : 0.092, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (f < 125 ? 0.31 : 0.205))
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.35)
  })
}
function event(e) {
  if (e.to && e.to !== myId) return
  if (e.msg) {
    const el = document.createElement('div')
    el.className = 'popup'
    el.textContent = e.msg
    const list = $('#popups')
    list.appendChild(el)
    if (list.children.length > 3) list.firstChild.remove()
    setTimeout(() => el.remove(), 2600)
  }
  if ((e.type !== 'spark' && e.type !== 'hit') || Math.random() > 0.72) play(e.type)
  view?.event(e)
}
for (const i of document.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon)
const soundIcon = () => {
  for (const b of document.querySelectorAll('[data-do="sound"]'))
    b.innerHTML = icon(options.sound ? 'sound' : 'mute')
}
soundIcon()
for (let i = 0; i < 16; i++) {
  const m = document.createElement('b')
  m.style.cssText = `left:${39 + Math.sin(i * 7) * 8 + 7}%;top:${34 + Math.cos(i * 7) * 15}%;animation-delay:-${i * 0.31}s`
  $('.motes').appendChild(m)
}
function unlock() {
  lockWanted = false
  if (document.pointerLockElement) {
    ignoreUnlock = performance.now() + 340
    document.exitPointerLock()
  }
}
function lock() {
  if (touch || screen || !mode || !world.requestPointerLock) return
  lockWanted = true
  try {
    world.requestPointerLock()?.catch(() => {
      lockWanted = false
    })
  } catch {
    lockWanted = false
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement && !lockWanted) unlock()
  if (!document.pointerLockElement && !screen && mode && lockWanted && performance.now() > ignoreUnlock)
    menu('pause')
})
document.addEventListener('pointerlockerror', () => {
  lockWanted = false
})
function hidePanel() {
  overlay.hidden = true
  screen = ''
  panel.innerHTML = ''
  clear()
  if (mode) lock()
}
const close = () => {
  if (screen === 'waiting') {
    room?.close()
    room = null
    session++
  }
  if (screen === 'settings') saveOptions()
  hidePanel()
}
function dialog(id, heading, content, wide = false) {
  screen = id
  unlock()
  clear()
  overlay.hidden = false
  panel.className = wide ? 'wide' : ''
  panel.innerHTML = `<header><h2>${heading}</h2><button class="close" aria-label="Close" data-do="close">${icon('close')}</button></header>${content}`
  panel.scrollTop = 0
  if (id === 'join') panel.querySelector('input').focus()
}
function saveOptions() {
  const n = $('input[name=name]')
  if (n) options.name = cleanName(n.value)
  write('options', options)
}
const count = (v) => [1, 2, 4].filter((i) => v & i).length
const discovered = () => Object.values(state.research).reduce((n, r) => n + count(r.seen), 0)
const roomLine = () =>
  code
    ? `<div class="row between"><span>Room code</span><span id="roomcode">${code}</span>${btn('invite', 'Copy', 'copy')}</div>`
    : ''
function menu(page) {
  switch (page) {
    case 'settings':
      dialog(
        page,
        'Settings',
        `<div class="stack">
     ${
       mode
         ? ''
         : `<label>Rat name<input name="name" maxlength="15" value="${profile().name}" autocomplete="off"></label>
     <div>Fur color</div><div class="row between">${colors.map((c, i) => `<button aria-label="Fur ${i + 1}" class="swatch ${i === options.fur ? 'active' : ''}" style="--fur:${c}" data-do="fur:${i}">${i === options.fur ? icon('check') : ''}</button>`).join('')}</div>`
     }
     <div class="row between">Sound ${btn('sound', '', options.sound ? 'sound' : 'mute')}</div>
     <div class="row between">Camera speed<input type="range" aria-label="Camera speed" min=".3" max="2.4" step=".1" value="${options.sensitivity}"></div>
     <div class="row between">Camera ${btn('camera', options.firstPerson ? 'First person' : 'Third person')}</div>
     <div class="row between">Graphics ${btn('quality', options.hd ? 'High' : 'Performance')}</div>
     ${btn('close', 'Done', 'check', 'yellow')}</div>`,
      )
      panel.querySelector('[type=range]').oninput = (e) => (options.sensitivity = +e.target.value)
      break
    case 'help': {
      const guide = touch
        ? [
            ['Left stick', 'Move'],
            ['Swipe', 'Look around'],
            ['Grab', 'Pick up or drop'],
            ['Use', 'Throw or use tool'],
            ['Twist + swipe', 'Rotate object'],
            ['Power', 'Switch equipment on or off'],
            ['Jump', 'Escape a friend’s grip'],
          ]
        : [
            ['WASD', 'Move'],
            ['Mouse / drag', 'Look around and aim'],
            ['Space / Shift', 'Jump / sprint'],
            ['V', 'Change camera'],
            ['E', 'Grab, drop or interact'],
            ['Click', 'Throw or fire a tool'],
            ['R + mouse', 'Rotate a held item'],
            ['Scroll', 'Adjust holding distance'],
            ['1 – 5', 'Paws, heat, cold, UV, spring'],
            ['F / L', 'Power equipment / lights'],
            ['N / B', 'Field notes / shop'],
            ['X', 'Recycle held item'],
            ['C', 'Copy invite link'],
            ['Esc / P', 'Lab menu'],
          ]
      dialog(
        page,
        'How to Play',
        `<h3>Find three quirks in each artifact.</h3><p class="desc">Grab the glowing cube. Try heating it, then switch to paws and throw it. New discoveries earn cheese for the whole lab.</p>
    <ul class="controls">${guide.map(([key, action]) => `<li><kbd>${key}</kbd>${action}</li>`).join('')}</ul>
    <p>Use the spring tool on two objects to connect them. Repeat to detach. Jump to wriggle free if another rat picks you up.</p>
    <p>Walk up the wheel ramp and run left or right to earn cheese, or land a basketball through the hoop. Recall a floating artifact from its field note.</p><p>Order free specimens at the chute or in the shop. Lab gear can break on hard impacts.</p>
    <p>Host a room and share the code with up to three friends. The host keeps the save.</p>
    <div class="stack" style="margin-top:1em">${btn('close', 'Got it', 'check', 'yellow')}</div>`,
      )
      break
    }
    case 'join':
      dialog(
        page,
        'Join Game',
        `<form class="stack" id="joinform"><label>Room code<input name="code" maxlength="6" autocomplete="off" spellcheck="false" placeholder="ABC123" value="${linkCode()}"></label>
     <div>You’ll join as ${profile().name}.</div>${btn('connect', 'Join Game', 'enter', 'yellow')}</form>`,
      )
      $('#joinform').onsubmit = (e) => {
        e.preventDefault()
        action('connect')
      }
      break
    case 'pause':
      dialog(
        page,
        mode === 'solo' ? 'Lab paused' : 'Lab menu',
        `<div class="stack">${roomLine()}
    ${btn('close', 'Resume', 'play', 'yellow')}
    <div class="row between">${btn('help', 'Controls', 'help')}${btn('settings', 'Settings', 'gear')}</div>
    <div class="row between">${btn('lights', state.light ? 'Lights off' : 'Lights on', 'bulb')}${btn('respawn', 'Respawn')}</div>
    ${me?.hold ? btn('recycle', 'Recycle held item') : ''}
    ${btn('exit', mode === 'guest' ? 'Leave room' : mode === 'host' ? 'Save & close room' : 'Save & quit', 'enter')}
    ${mode === 'host' ? '<p>Your friends can keep playing while this menu is open.</p>' : ''}</div>`,
      )
      break
    case 'shop': {
      const canCopy = state.objects.some((o) => o.id === me.hold && o.kind === 'artifact')
      dialog(
        page,
        'Lab supplies',
        `<div class="row between"><span>Delivered to your rat</span><h3>${icon('cheese')} ${state.money}</h3></div>
    <div class="grid">${Object.entries(catalog)
      .map(
        ([id, [name, cost, image, desc]]) =>
          `<button class="card" data-do="buy:${id}" ${cost > state.money || (id === 'clone' && !canCopy) || (id === 'jet' && me.jet) ? 'disabled' : ''}><div>${icon(image)}<span class="price">${cost ? icon('cheese') + cost : 'Free'}</span></div><h3>${name}</h3><p>${desc}</p></button>`,
      )
      .join('')}</div>`,
        true,
      )
      break
    }
    case 'book': {
      const items = state.objects.filter((o) => o.kind === 'artifact')
      const entries = Object.entries(state.research)
      const target = focus()?.seed
      entries.sort(
        ([a], [b]) =>
          Number(+b === target) - Number(+a === target) ||
          Number(items.some((o) => o.seed === +b)) - Number(items.some((o) => o.seed === +a)),
      )
      dialog(
        page,
        'Field notes',
        `<div class="between row"><h3>${discovered()} quirks found</h3>${btn('shop', 'Get supplies', 'cart', 'yellow')}</div><p>Earn 20 cheese per discovery and 30 extra for finishing a specimen.</p>
   ${entries
     .map(([key, r]) => {
       const s = specimen(+key),
         present = items.filter((o) => o.seed === +key).length
       const free = items.find((o) => o.seed === +key && !o.owner)
       return `<article class="note"><div class="row"><i style="background:hsl(${s.hue} 82% 52%)"></i><h3>${s.name}</h3>${present ? '' : ' (recycled)'}${present > 1 ? ' × ' + present : ''}${target === +key ? ' • selected' : ''}${free ? btn('recall:' + free.id, 'Recall', '', 'tiny') : ''}</div>${s.rules.map(([c, e], i) => (r.seen & (1 << i) ? `<div class="rule found">${icon('check')}${effects[e]} ${when[c]}</div>` : `<div class="rule">${icon('help')}${conditions[c]}</div>`)).join('')}</article>`
     })
     .join('')}`,
      )
      break
    }
  }
}
function linkCode() {
  const str = location.hash.slice(1).toUpperCase()
  return valid(str) ? str : ''
}
function invite() {
  const str = location.protocol === 'file:' ? code : location.href.split('#')[0] + '#' + code
  if (navigator.clipboard)
    navigator.clipboard.writeText(str).then(
      () => note(str === code ? 'Room code copied' : 'Invite link copied'),
      () => note('Room code  ' + code),
    )
  else note('Room code  ' + code)
}
function start(choice, save = null, joinCode = '') {
  const current = ++session
  const showError = (msg) => {
    end()
    dialog(
      'error',
      'Couldn’t connect',
      `<div class="stack"><p>${msg}</p>${btn('close', 'Back to menu', 'enter', 'yellow')}</div>`,
    )
  }
  const enter = (id, roomCode) => {
    if (current !== session) return
    mode = choice
    myId = id
    code = roomCode
    aim = freshAim()
    queue = []
    carry = 0
    if (mode !== 'guest') {
      lab = new Lab(save)
      lab.addRat(id, profile(), save?.jet || 0)
      state = lab.snapshot()
    }
    try {
      view ??= new View(world)
      view.reset()
      view.resize(options)
    } catch (e) {
      console.error(e)
      end()
      dialog(
        'error',
        '3D unavailable',
        '<p>The lab requires WebGL 2. Try enabling hardware acceleration or using a different browser.</p>',
      )
      return
    }
    title.hidden = true
    hud.hidden = false
    hidePanel()
    clock = lastSave = performance.now()
    lastHUD = 0
    if (code)
      note(
        mode === 'host'
          ? 'Room ' + code + (touch ? ' • Tap the code to copy' : ' • Press C to copy an invite')
          : 'Joined room ' + code,
      )
  }
  if (choice === 'solo') return enter('host', '')
  dialog(
    'waiting',
    joinCode ? 'Joining lab…' : 'Opening lab…',
    `<div class="stack"><p>Connecting to the room server…</p>${btn('close', 'Cancel')}</div>`,
  )
  try {
    room = new Room(joinCode, profile(), {
      host: (c) => enter('host', c),
      join: enter,
      add: (id, p) => {
        const t = lab.addRat(id, p)
        lab.emit('coin', t.o, t.o.name + ' joined the lab')
      },
      leave: (id) => {
        const t = lab?.rats.get(id)
        if (t) {
          lab.emit('note', t.o, t.o.name + ' left')
          lab.remove(id)
        }
      },
      input: (id, m) => lab?.input(id, m),
      sync: (s, events) => {
        state = s
        for (const e of events) event(e)
      },
      fail: showError,
      warn: note,
    })
  } catch {
    showError('This browser cannot start a WebRTC connection.')
  }
}
function saveLab() {
  if (lab && !write('save.' + mode, lab.save()) && !mutedSave) {
    note('Storage unavailable. This run won’t save.')
    mutedSave = true
  }
}
function end() {
  session++
  saveLab()
  room?.close()
  room = null
  mode = ''
  lab = null
  state = null
  me = null
  code = ''
  unlock()
  view?.reset()
  title.hidden = false
  hud.hidden = true
  $('#popups').replaceChildren()
  $('#toast').hidden = true
  hidePanel()
}
function action(key) {
  const [k, v] = key.split(':')
  switch (k) {
    case 'sound':
      options.sound = !options.sound
      write('options', options)
      soundIcon()
      break
    case 'help':
    case 'settings':
    case 'join':
    case 'pause':
    case 'shop':
    case 'book':
      menu(k)
      break
    case 'solo':
    case 'host': {
      const save = read('save.' + k)
      if (save?.version === 1)
        dialog(
          'load',
          k === 'host' ? 'Host Game' : 'Play Solo',
          `<div class="stack"><p>Saved lab • ${save.money} cheese • ${save.items.length} objects</p>${btn('load:' + k, 'Continue lab', 'play', 'yellow')}${btn('fresh:' + k, 'New lab', 'cube')}</div>`,
        )
      else start(k)
      break
    }
    case 'load':
      start(v, read('save.' + v))
      break
    case 'fresh':
      dialog(
        'fresh',
        'Replace saved lab?',
        `<div class="stack"><p>This will replace your ${v === 'solo' ? 'solo' : 'multiplayer'} save with a fresh enclosure.</p>${btn('new:' + v, 'Start fresh', 'cube', 'yellow')}${btn('close', 'Cancel')}</div>`,
      )
      break
    case 'new':
      start(v)
      break
    case 'connect': {
      const c = $('input[name=code]').value.trim().toUpperCase()
      if (!valid(c)) return note('Enter a valid 6-character room code')
      start('guest', null, c)
      break
    }
    case 'fur':
      options.fur = +v
      saveOptions()
      menu('settings')
      break
    case 'camera':
      options.firstPerson = !options.firstPerson
      saveOptions()
      view?.resize(options)
      menu('settings')
      break
    case 'quality':
      options.hd = !options.hd
      saveOptions()
      view?.resize(options)
      menu('settings')
      break
    case 'invite':
      invite()
      break
    case 'recall':
      send('recall', +v)
      close()
      break
    case 'buy':
      send('buy', v)
      close()
      break
    case 'lights':
    case 'respawn':
    case 'recycle':
      send(k)
      close()
      break
    case 'tool':
      aim.tool = +v
      lastHUD = 0
      break
    case 'exit':
      end()
      break
    case 'close':
      close()
      break
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-do]')
  if (!b || b.disabled) return
  e.preventDefault()
  play('click')
  action(b.dataset.do)
})
function focus() {
  if (!me || !state) return
  return targetFor(
    { ...me, yaw: aim.yaw, pitch: aim.pitch },
    state.objects,
    aim.tool > 0 && aim.tool < 4 ? 8 : 3.65,
  )
}
function drawHUD() {
  const target = focus()
  set(
    $('#stats'),
    `<span class="chip">${icon('cheese')} ${state.money}</span>${code ? btn('invite', code, 'group') : ''}<span class="chip">${icon('book')} ${discovered()}</span>${me.jet ? `<span class="chip">${icon('rocket')} ${Math.ceil(me.jet)}s</span>` : ''}${state.hoops ? `<span class="chip">${icon('ball')} ${state.hoops}</span>` : ''}`,
  )
  set(
    $('#hint'),
    `<span>${code ? state.objects.filter((o) => o.kind === 'rat').length + '/4 rats • ' : ''}${state.reverse ? 'Gravity flipped!' : !state.light ? 'Lights off' : code ? 'Live' : 'Solo lab'}</span><button title="Field notes (N)" aria-label="Field notes" data-do="book">${icon('book')}${touch ? '' : '<small>N</small>'}</button><button title="Shop (B)" aria-label="Shop" data-do="shop">${icon('cart')}${touch ? '' : '<small>B</small>'}</button><button title="Menu (Esc)" aria-label="Menu" data-do="pause">${icon('pause')}</button>`,
  )
  set(
    $('#tools'),
    tools
      .map(
        ([name, image], i) =>
          `<button aria-label="${name}" title="${name} (${i + 1})" data-do="tool:${i}" class="tool ${aim.tool === i ? 'active' : ''}"><kbd>${i + 1}</kbd>${icon(image)}${aim.tool === i ? `<span class="toolname">${name}</span>` : ''}</button>`,
      )
      .join(''),
  )
  const hold = !!me.hold
  let text = '',
    verb = hold ? 'Drop' : 'Grab'
  if (me.owner) text = '<strong>Jump to wriggle free!</strong>'
  else if (target) {
    const s = target.kind === 'artifact' ? specimen(target.seed) : null
    const name = s
      ? s.name
      : target.kind === 'rat'
        ? cleanName(target.name)
        : target.kind
          ? catalog[target.kind][0]
          : target.label
    if (!target.kind) verb = target.action
    if (target.kind === 'anvil' && !hold) verb = 'Drag'
    const found = s ? state.research[target.seed].seen : 0
    const sub = s ? conditions[s.rules.find((r, i) => !(found & (1 << i)))?.[0]] || 'Fully researched!' : ''
    const power = actions[target.kind]
    const temp =
      s || (aim.tool > 0 && aim.tool < 4 && target.kind) ? ' • ' + Math.round(target.temp) + '°C' : ''
    text = `<div class="row"><kbd>${touch ? 'Grab' : 'E'}</kbd>${verb} <strong>${name}</strong> ${s ? ' ' + count(found) + '/3' : ''}${temp}</div>`
    if (sub)
      text += `<div class="next">${sub}${target.fx.length ? '  •  ' + target.fx.map((e) => effects[e]).join(', ') : ''}</div>`
    if (power)
      text += `<div class="next">${touch ? 'Power' : 'F'}  ${target.fuse > 0 ? Math.ceil(target.fuse) + 's!' : power + (target.kind === 'bomb' ? '' : target.on ? ' off' : ' on')} • ${Math.max(0, target.hp)}% intact</div>`
  } else if (me.link) text = 'Choose a second object'
  else if (me.inWheel) text = me.wheeling ? 'Running the wheel' : 'Run left or right to spin the wheel'
  else if (!discovered()) text = 'Find the glowing mint cube'
  set($('#target'), text)
  const keys = hold
    ? [
        ['Click', tools[aim.tool][2]],
        ['R + mouse', 'Rotate'],
        ['Scroll', 'Reach'],
        ['X', 'Recycle'],
      ]
    : [
        ['WASD', 'Move'],
        ['Space', 'Jump'],
        ['Click', aim.tool ? tools[aim.tool][2] : 'Grab'],
        ['N', 'Field notes'],
      ]
  set($('#keys'), !hold && !aim.tool ? '' : keys.map(([k, v]) => `<div><kbd>${k}</kbd>${v}</div>`).join(''))
}
function send(action, item) {
  if (!mode || !me) return
  const m = { ...aim, firstPerson: options.firstPerson, action, item, x: 0, z: 0 }
  if (!screen) {
    m.x = joy.x + (buttons.KeyD ? 1 : 0) - (buttons.KeyA ? 1 : 0)
    m.z = joy.z + (buttons.KeyS ? 1 : 0) - (buttons.KeyW ? 1 : 0)
    m.run = buttons.ShiftLeft || buttons.ShiftRight
    m.fly = buttons.Space
    m.jump = buttons.jump
    m.fire = buttons.fire
    m.rotate = buttons.KeyR
  }
  if (lab) lab.input(myId, m)
  else room?.input(m)
  buttons.jump = false
  aim.rx = aim.ry = 0
  lastInput = performance.now()
}
function pickup() {
  if (focus()?.id === 'shop') menu('shop')
  else send('pickup')
}
function fire() {
  if (!aim.tool && !me?.hold && !focus()?.kind) return pickup()
  buttons.fire = true
  send('fire')
}
function look(x, y) {
  if (!mode || screen) return
  const speed = 0.004 * options.sensitivity * (touch ? 1.66 : 1)
  if (buttons.KeyR && me?.hold) {
    aim.rx -= x * speed * 2
    aim.ry -= y * speed * 2
    return
  }
  aim.yaw -= x * speed
  aim.pitch = clamp(
    aim.pitch - y * speed,
    options.firstPerson ? -1.51 : -1.14,
    options.firstPerson ? 1.48 : 0.98,
  )
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.code
  if (screen) {
    if (
      k === 'Escape' ||
      (screen === 'book' && k === 'KeyN') ||
      (screen === 'shop' && k === 'KeyB') ||
      (screen === 'pause' && k === 'KeyP')
    ) {
      e.preventDefault()
      close()
    }
    return
  }
  if (!mode || !me) return
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(k)) e.preventDefault()
  buttons[k] = true
  if (k === 'Space') buttons.jump = true
  if (k === 'KeyE') pickup()
  if (k === 'KeyF') send('use')
  if (k === 'KeyV') {
    options.firstPerson = !options.firstPerson
    saveOptions()
    view.resize(options)
  }
  if (k === 'KeyL') send('lights')
  if (k === 'KeyX') send('recycle')
  if (k === 'KeyC' && code) invite()
  if (k === 'KeyN' || k === 'Tab') menu('book')
  if (k === 'KeyB') menu('shop')
  if (k === 'KeyP' || k === 'Escape') menu('pause')
  if (k.startsWith('Digit') && +e.key > 0 && +e.key <= 5) {
    aim.tool = +e.key - 1
    lastHUD = 0
  }
})
window.addEventListener('keyup', (e) => (buttons[e.code] = false))
window.addEventListener('blur', () => {
  clear()
  if (mode === 'solo' && !screen) menu('pause')
})
window.addEventListener('pagehide', () => {
  if (room) end()
  else saveLab()
})
window.addEventListener('resize', () => view?.resize(options))
world.addEventListener(
  'wheel',
  (e) => {
    if (!screen) aim.reach = clamp(aim.reach - Math.sign(e.deltaY) * 0.19, 1.4, 3.2)
  },
  { passive: true },
)
world.addEventListener('contextmenu', (e) => e.preventDefault())
world.addEventListener('pointerdown', (e) => {
  if (screen || !mode || !me) return
  if (e.button === 2) {
    buttons.KeyR = true
    return
  }
  if (document.pointerLockElement) {
    fire()
    return
  }
  drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }
  world.setPointerCapture(e.pointerId)
})
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement && Math.abs(e.movementX) < 500 && Math.abs(e.movementY) < 500)
    look(e.movementX, e.movementY)
})
world.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId || document.pointerLockElement) return
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y
  drag.moved += Math.hypot(x, y)
  drag.x = e.clientX
  drag.y = e.clientY
  look(x, y)
})
window.addEventListener('pointerup', (e) => {
  if (e.button === 2) buttons.KeyR = false
  else {
    if (drag?.id === e.pointerId) {
      if (drag.moved < 6 && !screen && mode) {
        fire()
        if (!touch) lock()
        else buttons.fire = false
      }
      drag = null
    }
    if (e.pointerType === 'mouse') buttons.fire = false
  }
})
if (touch) {
  const pad = $('#pad')
  for (const [id, label] of [
    ['KeyR', 'Twist'],
    ['power', 'Power'],
    ['grab', 'Grab'],
    ['fire', 'Use'],
    ['Space', 'Jump'],
  ]) {
    const b = document.createElement('button')
    b.textContent = label
    pad.appendChild(b)
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      if (id === 'grab') pickup()
      else if (id === 'power') send('use')
      else if (id === 'fire') fire()
      else {
        buttons[id] = true
        if (id === 'Space') buttons.jump = true
      }
    })
    b.addEventListener('lostpointercapture', () => {
      buttons[id] = false
    })
  }
  const stick = $('#stick')
  const move = (e) => {
    if (!stick.hasPointerCapture(e.pointerId)) return
    const b = stick.getBoundingClientRect(),
      r = b.width / 2
    const x = e.clientX - b.left - r,
      y = e.clientY - b.top - r,
      len = Math.max(Math.hypot(x, y), 0.6 * r)
    joy = { x: x / len, z: y / len }
    $('#stick div').style.transform = `translate(${joy.x * r * 0.54}px,${joy.z * r * 0.54}px)`
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture = () => {
    joy = { x: 0, z: 0 }
    $('#stick div').style.transform = ''
  }
}
function frame(now, background = false) {
  if (!background) requestAnimationFrame(frame)
  if (!mode || !state || !view) return
  const dt = clamp((now - clock) / 1000, 0, 0.105)
  clock = now
  me = state.objects.find((o) => o.id === myId)
  if (!me || (mode === 'solo' && screen)) return
  if (!screen) {
    const axis = (a, b) => (buttons[a] ? 1 : 0) - (buttons[b] ? 1 : 0)
    look(axis('ArrowRight', 'ArrowLeft') * dt * 530, axis('ArrowDown', 'ArrowUp') * dt * 350)
  }
  if (lab || now - lastInput > 32) send()
  if (lab) {
    carry += dt
    while (carry >= 1 / 60) {
      lab.step()
      carry -= 1 / 60
    }
    state = lab.snapshot()
    me = state.objects.find((o) => o.id === myId)
    for (const e of lab.events) event(e)
    if (room) {
      queue.push(...lab.events)
      if (!room.sent || now - room.sent > 48) {
        room.send(state, queue)
        queue = []
        room.sent = now
      }
    }
    lab.events.length = 0
    if (background) return
    if (now - lastSave > 8000) {
      saveLab()
      lastSave = now
    }
  }
  if (now - lastHUD > 68) {
    lastHUD = now
    drawHUD()
  }
  view.draw(state, me, aim, focus(), dt, !lab)
}
setInterval(() => {
  if (document.hidden && mode === 'host') frame(performance.now(), true)
}, 60)
if (linkCode()) menu('join')
requestAnimationFrame(frame)
