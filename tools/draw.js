// What the ports draw with. One unit is one cell; the whole picture is scaled up at the end.
const out = [], css = new Map(), defs = []
let ids = 0
const n2 = v => String(+(+v).toFixed(2)).replace(/^(-?)0\./, '$1.')
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const add = s => { out.push(s) }

// cells: [x, y, { bg, fg, ch, a }] -> one dashed path a tile colour, one text a row of characters
const cells = (list, seed = 0) => {
  const tiles = new Map(), chars = new Map()
  const push = (m, k, v) => (m.has(k) ? m.get(k).push(v) : m.set(k, [v]))
  for (const [x, y, c] of list) {
    const a = Math.round(Math.max(0, Math.min(1, c.a)) * 20) / 20
    if (!a) continue
    if (c.bg) push(tiles, `${c.bg}|${a}`, [x, y])
    const ch = c.ch ?? glyph(c.bg ? GLYPHS : LOOSE, Math.round(x) + seed, Math.round(y), 0)
    if (ch && (!c.bg || c.fg !== c.bg)) push(chars, `${c.fg}|${a}`, [x, y, ch])
  }
  const byRow = (p, q) => p[1] - q[1] || p[0] - q[0]
  let s = ''
  for (const [k, list] of tiles) {
    const [color, a] = k.split('|')
    let d = ''
    list.sort(byRow)
    for (let i = 0; i < list.length;) {
      let j = i + 1
      while (j < list.length && list[j][1] === list[i][1] && Math.abs(list[j][0] - list[i][0] - (j - i)) < .01) j++
      d += `M${n2(list[i][0])} ${n2(list[i][1])}h${n2(j - i - .18)}`
      i = j
    }
    s += `<path class="t" stroke="${color}"${a === '1' ? '' : ` opacity="${n2(a)}"`} d="${d}"/>`
  }
  for (const [k, list] of chars) {
    const [color, a] = k.split('|')
    list.sort(byRow)
    let rowsOf = ''
    for (let i = 0; i < list.length;) {
      let j = i
      while (j < list.length && list[j][1] === list[i][1]) j++
      const row = list.slice(i, j)
      rowsOf += `<text y="${n2(row[0][1])}" x="${row.map(r => n2(r[0])).join(' ')}">${esc(row.map(r => r[2]).join(''))}</text>`
      i = j
    }
    s += `<g fill="${color}"${a === '1' ? '' : ` opacity="${n2(a)}"`}>${rowsOf}</g>`
  }
  return s
}

const key = (name, body) => { css.set(name, body); return name }
// g: a group with an animation, and where it rests with the animation taken out
const g = (inner, anim, rest = '') => `<g${rest ? ` ${rest}` : ''}${anim ? ` style="animation:${anim}"` : ''}>${inner}</g>`
const at = (x, y, inner) => `<g transform="translate(${n2(x)} ${n2(y)})">${inner}</g>`
const fade = (a, inner) => (a >= 1 ? inner : `<g opacity="${n2(a)}">${inner}</g>`)

const slide = (x0, x1, dur, done, inner, y0 = 0, y1 = 0) => { // from one place to another, over and over; done: 0..1 at the start
  const k = key(`s${[x0, y0, x1, y1].map(v => n2(v).replace('-', 'm').replace('.', 'p')).join('_')}`,
    `from{transform:translate(${n2(x0)}px,${n2(y0)}px)}to{transform:translate(${n2(x1)}px,${n2(y1)}px)}`)
  return g(inner, `${k} ${n2(dur)}s linear ${n2(-dur * done)}s infinite`,
    `transform="translate(${n2(x0 + (x1 - x0) * done)} ${n2(y0 + (y1 - y0) * done)})"`)
}
// the old drift(): x from -w to cols + w
const drifting = (f, v, w, inner, left = false) => {
  const span = cols + w * 2, a = -w, b = cols + w
  return slide(left ? cols - a : a, left ? cols - b : b, span / v, ((f % 1) + 1) % 1, inner)
}
// a sine: from -x,-y to x,y and back; w is the old angular speed, ph a phase
const swing = (x, y, w, ph, inner) => {
  const k = key(`w${n2(x)}_${n2(y)}`.replace(/\./g, 'p').replace(/-/g, 'm'),
    `from{transform:translate(${n2(-x)}px,${n2(-y)}px)}to{transform:translate(${n2(x)}px,${n2(y)}px)}`)
  return g(inner, `${k} ${n2(Math.PI / w)}s ease-in-out ${n2(-(((ph % 6.28) + 6.28) % 6.28) / w)}s infinite alternate`)
}
const frames = (list, rate, ph = 0) => { // drawings that take turns
  const n = list.length, dur = n / rate
  if (n === 1) return list[0]
  key(`f${n}`, `0%{opacity:1}${n2(100 / n)}%,to{opacity:0}`)
  return list.map((s, i) => g(s, `f${n} ${n2(dur)}s step-end ${n2(-(((n - i + ph) % n) / rate))}s infinite`, i ? 'opacity="0"' : '')).join('')
}
const pulse = (lo, dur, delay, inner) =>
  g(inner, `${key(`p${Math.round(lo * 100)}`, `from{opacity:${n2(lo)}}to{opacity:1}`)} ${n2(dur)}s ease-in-out ${n2(-delay)}s infinite alternate`)

const glow = (cx, cy, r, color, a) => {
  const id = `g${color.slice(1)}`
  if (!defs.some(d => d.includes(`"${id}"`)))
    defs.push(`<radialGradient id="${id}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`)
  return `<circle cx="${n2(cx - .5)}" cy="${n2(cy - .5)}" r="${n2(r)}" fill="url(#${id})" opacity="${n2(a)}"/>`
}
const cellsOf = (art, pal) => art.flatMap((row, y) => [...row].flatMap((k, x) => (pal[k] ? [[x, y, pal[k]]] : [])))
const sprite = (art, pal, { halo, shadow, seed = 0 } = {}) => {
  const list = cellsOf(art, pal)
  return (shadow ? cells(list.filter(c => c[2].bg).map(([x, y]) => [x + .8, y + .8, { bg: shadow, fg: shadow, ch: '', a: .4 }])) : '')
    + (halo ? cells(haloOf(art).map(([x, y]) => [x, y, { fg: halo, a: .3 }]), seed) : '')
    + cells(list, seed)
}

// The still cells of the old scene; the ones that breathe go into a few groups that do so together
const still = (pick = () => true, look = scene.cell) => {
  const fixed = [], alive = Array.from({ length: 6 }, () => [])
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const seen = Array.from({ length: 16 }, (_, i) => look(x, y, cols, rows, i * 1.37)), c = seen[0] ?? seen[5]
    if (!c || seen.filter(Boolean).length < 15 || !pick(c, x, y)) continue // (what comes and goes moves: a port draws it)
    const as = seen.filter(Boolean).map(s => s.a), hi = Math.max(...as)
    if (hi - Math.min(...as) > .08) alive[Math.floor(hash(x, y, 99) * 6)].push([x, y, { ...c, a: hi }])
    else fixed.push([x, y, c])
  }
  return cells(fixed) + alive.map((l, i) => pulse(.3, 1.7 + i * .6, i * 1.3, cells(l))).join('')
}
// A sheet of loose characters that scrolls without a seam
const sheet = (odds, seed, c, vx, vy, { top = 0, bottom = rows, wide = 0 } = {}) => {
  const P = bottom - top + 2, W = cols + 2, up = vy !== 0, list = []
  for (let y = 0; y < P; y++) for (let x = -wide; x < W + wide; x++) if (hash(x, y, seed) < odds) list.push([x, y + top, c])
  const id = `h${ids++}`, dx = up ? vx * P / Math.abs(vy) : Math.sign(vx) * W, dy = Math.sign(vy) * P
  defs.push(`<g id="${id}">${cells(list)}</g>`)
  return slide(0, dx, up ? P / Math.abs(vy) : W / Math.abs(vx), 0,
    `<use href="#${id}"/><use href="#${id}" x="${n2(-dx)}" y="${n2(-dy)}"/>`, 0, dy)
}
// Something quick now and then: crosses dx,dy in `secs`, then waits out the rest of `every`
const dash = (dx, dy, secs, every, delay, inner) => {
  const p = secs / every * 100, k = key(`q${ids++}`, `0%{opacity:0;transform:translate(0,0)}${n2(p / 2)}%{opacity:1;transform:translate(${n2(dx / 2)}px,${n2(dy / 2)}px)}`
    + `${n2(p)}%,to{opacity:0;transform:translate(${n2(dx)}px,${n2(dy)}px)}`)
  return g(inner, `${k} ${every}s linear ${n2(-delay)}s infinite`, 'opacity="0"')
}
// Round a closed path, by places: pts = [x, y, degrees?, opacity?]
const orbit = (pts, dur, inner) => {
  const k = key(`o${ids++}`, pts.map(([x, y, r, o], i) =>
    `${n2(i / (pts.length - 1) * 100)}%{transform:translate(${n2(x)}px,${n2(y)}px)${r === undefined ? '' : ` rotate(${n2(r)}deg)`}${o === undefined ? '' : `;opacity:${o}`}}`).join(''))
  const [x, y, r = 0] = pts[0]
  return g(inner, `${k} ${n2(dur)}s linear infinite`, `transform="translate(${n2(x)} ${n2(y)}) rotate(${n2(r)})"`)
}

const finish = () => {
  const [kind, stops] = sky.split('|'), [type, ...n] = kind.split(' '), W = 1936, H = 1100
  const stopList = stops.split(',').map(s => { const [c, o] = s.split(' '); return `<stop offset="${o / 100}" stop-color="${c}"/>` }).join('')
  const [rx, ry, cx, cy] = n.map(v => v / 100)
  const grad = type !== 'radial' ? `<linearGradient id="sky" x2="0" y2="1">${stopList}</linearGradient>`
    : `<radialGradient id="sky" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${cy}) scale(${rx} ${ry})">${stopList}</radialGradient>`
  const bands = band ? `<linearGradient id="bands">${[[.16, 0], [.25, 1], [.35, 0], [.66, 0], [.77, .7], [.88, 0]]
    .map(([o, k]) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${n2(band * k)}"/>`).join('')}</linearGradient>` : ''
  // the old engine dimmed the chat's column; a soft veil of the page colour does it here
  const veil = `<linearGradient id="veil">${[[.22, 0], [.36, .4], [.72, .4], [.86, 0]]
    .map(([o, a]) => `<stop offset="${o}" stop-color="${bg}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
  const u = W / cols, rect = f => `<rect width="${W}" height="${H}" fill="url(#${f})"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><style>`
    + `text{font:bold .59px Consolas,"Cascadia Code",Menlo,monospace;text-anchor:middle;transform:translate(.41px,.21px)}`
    + `.t{fill:none;stroke-width:.82;stroke-dasharray:.82 .18}`
    + [...css].map(([k, v]) => `@keyframes ${k}{${v}}`).join('') + `</style><defs>${grad}${bands}${veil}`
    + `<pattern id="grid" width="${n2(u)}" height="${n2(u)}" patternUnits="userSpaceOnUse"><path d="M0 ${n2(u)}V0H${n2(u)}" fill="none" stroke="#a0b4ff" stroke-opacity=".07"/></pattern>`
    + `${defs.join('')}</defs>${rect('sky')}${band ? rect('bands') : ''}${rect('grid')}`
    + `<g transform="scale(${n2(u)}) translate(.09 .5)">${out.join('')}</g>${rect('veil')}</svg>`
}
