const icons = {
  play: '<path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 23 5 20Z"/>',
  group:
    '<circle fill="currentColor" cx="9" cy="7" r="4"/><path fill="currentColor" d="M1 20v-2q1-5 8-5t8 5v2Z"/><path d="M16 4q6 2 1 6M19 14q4 2 3 6h-2"/>',
  enter: '<path d="M11 3h8q2 0 2 2v14q0 2-2 2h-8M2 12h13m-6-6 6 6-6 6"/>',
  gear: '<path fill="currentColor" fill-rule="evenodd" d="M10 1h4l1 3 2 1 3-1 2 4-2 2v4l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-4L2 8l2-4 3 1 2-1Zm2 6a5 5 0 1 0 .01 0Z" stroke-width="1"/>',
  sound: '<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M16 8q4 4 0 8m3-12q7 8 0 16"/>',
  mute: '<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="m16 9 6 6m-6 0 6-6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3.1 3.1 0 1 1 4.6 2.4Q12 12 12 14m0 3v.1"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  cheese:
    '<path fill="#ffb626" d="M2 12 16 4q5 1 6 6v10H2Z"/><path d="M2 12l20-2" /><path stroke="#9d510d" d="M6 16h.4m11-2h1m-5 3h.1"/>',
  book: '<rect x="5" y="3" width="16" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m4-9h6m-6 4h4"/>',
  hand: '<path d="M6 12V6a1.9 1.9 0 0 1 3.8 0v4-6a1.9 1.9 0 0 1 3.8 0v6-5a1.9 1.9 0 0 1 3.8 0v6-3a1.9 1.9 0 0 1 3.8 0v6q0 8-8 8-5 0-7-4l-4-6q-.5-4 2.5-2z"/>',
  hot: '<path fill="#ff8646" d="M13 2q-5 9 2 8l2-3q9 13-5 15Q0 21 5 10l3 2Q6 6 13 2Z"/>',
  cold: '<path d="M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3m0 18-3-3-3 3m-6-6 4 1 1 4M16 4l1 4 4 1m0 6-4 1-1 4M8 4 7 8 3 9"/>',
  bulb: '<path fill="#c583fe" d="M9 17q0-2-3-5A7 7 0 1 1 18 12q-3 3-3 5Z"/><path d="M10 21h4"/>',
  spring:
    '<path d="M2 7h4c7 0 1 14-2 11S5 5 9 5c6 0 3 16-1 14S11 4 15 4c5 0 2 16-2 15S17 5 20 5q4 0 0 12h3" stroke-width="2"/>',
  cube: '<path d="m2 7 10-5 10 5v11l-10 5-10-5Zm0 0 10 5 10-5m-10 5v10"/>',
  box: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m4 4 16 16m0-16L4 20"/>',
  ball: '<circle cx="12" cy="12" r="10" fill="#ff9950"/><path d="M12 2v20M2 12h20M5 5q8 7 0 14M19 5q-8 7 0 14"/>',
  copy: '<rect x="9" y="9" width="12" height="13" rx="2"/><path d="M5 16H3V2h13v3"/>',
  bomb: '<circle cx="10" cy="14" r="8"/><path d="m14 7 4-4 3 1"/>',
  weight:
    '<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="12" cy="12" r="4"/><path d="m6 6 1 1M18 18l-1-1"/>',
  rocket:
    '<path d="M6 17Q4 8 12 2q8 6 6 15Zm4 4h4M3 19v-6l3-3m15 9v-6l-3-3"/><circle cx="12" cy="10" r="1"/>',
  balloon: '<ellipse cx="12" cy="9" rx="7" ry="8"/><path d="M12 17q3 2 0 5"/>',
  fan: '<path d="M12 12C3 1 20-4 12 12c11-9 16 8 0 0 9 11-8 16 0 0C1 21-4 4 12 12Z"/>',
  orbit:
    '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="11" ry="6" transform="rotate(-35 12 12)"/>',
  cart: '<path d="M2 3h3l3 13h11l3-9H6M9 21h.5m8 0h.5"/>',
  pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
  check: '<path d="m3 13 6 6L21 5"/>',
}
export function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${icons[name] || ''}</svg>`
}
