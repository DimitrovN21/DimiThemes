// The old canvas engine (legacy/engine.js) as a theme shader. tools/build.mjs fills the @ marks.
// Scalars and records only, so tools/render.mjs can run the same text on the CPU.
import { abs, atan, buffer, clamp, composer, cos, dt, exp, floor, fract, int, max, min, mod, picture, PI, shader, shapes, signed, sin, pow, size, sqrt, table, time, unsigned, values, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// thinking: 3x speed. chat: a reply is on screen, so its column is dimmed. veil: the person's own, in its place
const live = values({ thinking: [0, 1], chat: [0, 1], error: [0, 1], grid: [0, 1], speed: [0, 16], cell: [0, 22], veil: [0, 1], waiting: [0, 1] })
const clock: Buffer = buffer({ size: [1, 1], float: 32 }, () => vec4(clock.at(vec2(0, 0)).x + min(dt, 0.25) * live.speed * (1 + 2 * live.thinking), 0, 0, 1))
const now = () => clock.at(vec2(0, 0)).x

const cellSize = () => min(max(floor(live.cell + 0.5), 8), @most)
const colsOf = () => -floor(-size.x / cellSize())
const rowsOf = () => -floor(-size.y / cellSize())
// The chat's column sits in the middle of what the sidebar leaves
const sideOf = () => floor(clamp(composer.x + composer.z - 1, 0, 0.4) * size.x / cellSize() + 0.5)

const imul = (a, b) => int(a * b)
const hash = (a, b, c) => {
  const h = int(imul(int(a), int(374761393)) ^ imul(int(b), int(668265263)) ^ imul(int(c), int(1442695041)))
  const k = imul(int(h ^ (h >>> 13)), int(1274126177))
  return unsigned(int(k ^ (k >>> 16))) / 4294967296
}
const round = x => floor(x + 0.5)
const hypot = (x, y) => sqrt(x * x + y * y)
const drift = (cols, f, t, v, w) => mod(f * (cols + w * 2) + t * v, cols + w * 2) - w
const frameOf = (n, t, rate, phase) => mod(floor(t * rate + phase), n)
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) * ((x - cx) / rx) + ((y - cy) / ry) * ((y - cy) / ry)
const rising = (x, y, t, v, odds) => hash(x, floor(y + t * v), 11) < odds

const redOf = c => floor(c / 65536)
const greenOf = c => mod(floor(c / 256), 256)
const blueOf = c => mod(c, 256)
const shade = (c, k) => {
  const to = k > 0 ? 255 : 0, m = abs(k)
  return round(redOf(c) + (to - redOf(c)) * m) * 65536 + round(greenOf(c) + (to - greenOf(c)) * m) * 256 + round(blueOf(c) + (to - blueOf(c)) * m)
}

// Characters: 14 x 24 half points each, 28 bits a number. 1 to 6 are the letters of a tile, 7 to 11 the loose ones
const LETTERS = table([@letters], 'int')
const inkAt = (g, x, y, u) => { // two half points side by side, mixed
  if (y < 0 || y > 23) return 0
  const n = (g - 1) * 12 + floor(y / 2), word = LETTERS.at(floor(n / 4))[int(mod(n, 4))], line = int(int(word >>> int(mod(y, 2) * 14)) & 16383)
  const l = x < 0 ? 0 : signed(int(line >>> int(max(x, 0))) & 1), r = x > 12 ? 0 : signed(int(line >>> int(x + 1)) & 1)
  return l * (1 - u) + r * u
}
const inkOf = (g, lx, ly, c) => {
  const k = 13 / round(c * 13 / 22), qx = ((lx - c / 2) * k + 3.5) * 2 - 0.5, qy = ((ly - c / 2 - 1) * k + 6) * 2 - 0.5
  if (qx < -1 || qy < -1 || qx > 14 || qy > 24) return 0
  const x = floor(qx), y = floor(qy), u = qx - x, v = qy - y
  return inkAt(g, x, y, u) * (1 - v) + inkAt(g, x, y + 1, u) * v
}
const shuffle = (n, x, y, t) => floor(hash(x, y, floor(t * 1.2 + hash(y, x, 0) * 7)) * n)
// -1: a tile's letters, taking turns. -2: the loose ones
const letterOf = (g, x, y, t) => (g === -1 ? 1 + shuffle(6, x, y, t) : g === -2 ? 7 + shuffle(5, x, y, t) : g)

const over = (d, c, a) => ({ r: d.r * (1 - a) + redOf(c) / 255 * a, g: d.g * (1 - a) + greenOf(c) / 255 * a, b: d.b * (1 - a) + blueOf(c) / 255 * a, a: d.a * (1 - a) + a })
const boxOf = (lx, ly, c, px) => {
  const x = abs(lx - c / 2) - (c / 2 - 5), y = abs(ly - c / 2) - (c / 2 - 5)
  return clamp(0.5 - (hypot(max(x, 0), max(y, 0)) + min(max(x, y), 0) - 3) / px, 0, 1)
}
const put = (d, lx, ly, c, px, bg, fg, a, g) => {
  const k = clamp(a, 0, 1)
  if (k < 0.01) return d
  const on = bg >= 0 ? over(d, bg, k * boxOf(lx, ly, c, px)) : d
  return g > 0 ? over(on, fg, k * inkOf(g, lx, ly, c)) : on
}
const keep = x => {
  if (live.chat < 0.01 || live.veil > 0.01) return 1
  const c = cellSize(), inside = min(x - composer.x * size.x, composer.z * size.x - x)
  return 1 - 0.75 * live.chat * clamp((inside + c) / (3 * c), 0, 1)
}

// A cell: its tile (-1: none), its letter's colour, how strong, which letter, and how far the chat may dim it
const none = () => ({ bg: -1, fg: 0, a: 0, g: 0, low: 0 })
const tileOf = (bg, fg, a) => ({ bg, fg, a, g: -1, low: 0 })
const loose = (fg, a) => ({ bg: -1, fg, a, g: -2, low: 0 })
const char = (g, fg, a) => ({ bg: -1, fg, a, g, low: 0 })
const near = (x, y, fg, a, odds) => (hash(x, y, 3) < odds ? loose(fg, a) : none())
const twinkle = (x, y, t, fg, odds) => {
  const s = hash(x, y, 9)
  return s < odds ? char(s < odds / 3 ? G'+' : G'.', fg, 0.2 + 0.5 * (0.5 + 0.5 * sin(t * (1 + s * 200) + s * 1000))) : none()
}
const DIR = table([@dir])
const LOOKS = table([@looks])

@scene

const field = buffer({ size: [256, 144], float: 32, filter: 'nearest' }, p => {
  const x = floor(p.cell.x), y = floor(p.cell.y), cols = colsOf(), rows = rowsOf()
  if (x >= cols || y >= rows) return vec4(-1, 0, 0, 0)
  const t = now(), c = cell(x, y, cols, rows, t)
  return vec4(c.bg, c.fg, c.a, letterOf(c.g, x, y, t) + c.low * 0.5)
})

const ground = picture(p => {
  const c = cellSize(), X = p.point.x, Y = size.y - p.point.y, u = X / size.x, v = Y / size.y
  const s = @sky
  const band = @band
  const x = floor(X / c), y = floor(Y / c), lx = X - x * c, ly = Y - y * c
  const lines = max(lx < 1 ? 1 : 0, ly < 1 ? 1 : 0) * 0.05
  const base = over(over({ r: s.x, g: s.y, b: s.z, a: 1 }, 0xffffff, band), 0xa0b4ff, lines)
  const f = field.at(vec2(x, y)), g = floor(f.w + 0.01), low = (f.w - g) * 2
  const d = put(base, lx, ly, c, p.px, f.x, f.y, clamp(f.z, 0, 1) * max(low, keep((x + 0.5) * c)), g)
  const e = min(min(X, size.x - X), min(Y, size.y - Y)) / 40
  const w = over(d, @accent, 0.15 * exp(-e * e) * live.waiting * (0.675 - 0.325 * cos(time * PI / 1.6)))
  return vec4(w.r, w.g, w.b, 1)
})

// The sprites, drawn over the cells: art as packed numbers, a frame after another
const ART = table([@art], 'int')
const artAt = (off, w, h, x, y) => {
  if (x < 0 || y < 0 || x >= w || y >= h) return 0
  const i = y * w + x, n = off + floor(i / @per), word = ART.at(floor(n / 4))[int(mod(n, 4))]
  return signed(int(word >>> int(mod(i, @per) * @bits)) & @mask)
}
@palette
const put1 = (x, y, m, frame, dir, key, glow, more) => ({ x, y, m, frame, dir, key, glow, more })
const gone = () => put1(0, 0, 0, 0, 0, 0, 0, 0)

@stamps

const sprites = shapes({ count: 4, instances: @count, cover: @cover, draw: 'strip' }, (vertex, i) => {
  const c = cellSize(), t = now(), s = stamp(i, colsOf(), rowsOf(), t), D = DIR.at(s.dir), L = LOOKS.at(s.dir)
  const ox = ((live.grid > 0.5 ? round(s.x) : s.x) - L.x) * c, oy = ((live.grid > 0.5 ? round(s.y) : s.y) - L.x) * c
  const pad = max(1, @reachS - min(D.y, D.z) / 2) * c
  const X = ox - pad + mod(vertex, 2) * (D.y * c + pad * 2), Y = oy - pad + floor(vertex / 2) * (D.z * c + pad * 2)
  if (s.m < 0.005 && s.glow < 0.005) return { hide: true }
  return { at: vec2(X / size.x * 2 - 1, 1 - Y / size.y * 2), a: vec4(ox, oy, s.m, s.frame), b: vec4(s.dir, s.key, s.glow, s.more) }
}, p => {
  const c = cellSize(), t = now(), X = p.point.x, Y = size.y - p.point.y
  const ox = p.a.x, oy = p.a.y, m = p.a.z, frame = round(p.a.w), dir = round(p.b.x), k = round(p.b.y) * 997, more = p.b.w
  const D = DIR.at(dir), L = LOOKS.at(dir), w = D.y, h = D.z
  // the glow was a "screen" blend: it adds light, and covers as much as it is bright
  const far = L.w > 0 ? hypot(X - ox - w / 2 * c, Y - oy - h / 2 * c) / (@reachP * c) : 1
  const lit = p.b.z * keep(ox + w / 2 * c) * max(0, 1 - far), gr = redOf(L.z) / 255 * lit, gg = greenOf(L.z) / 255 * lit, gb = blueOf(L.z) / 255 * lit
  let d = { r: gr, g: gg, b: gb, a: gr * 0.3 + gg * 0.5 + gb * 0.2 }
  const x = floor((X - ox) / c), y = floor((Y - oy) / c), lx = X - ox - x * c, ly = Y - oy - y * c, seen = keep(ox + (x + 0.5) * c)
  if (L.y >= 0) {
    const sx = floor((X - ox) / c - 0.8), sy = floor((Y - oy) / c - 0.8), i = kindAt(D.x, w, h, sx, sy, frame, more, t)
    if (i > 0) { if (palAt(i + D.w).x >= 0) d = put(d, X - ox - (sx + 0.8) * c, Y - oy - (sy + 0.8) * c, c, p.px, L.y, 0, 0.4 * m * keep(ox + (sx + 1.3) * c), 0) }
  }
  const i = kindAt(D.x, w, h, x, y, frame, more, t)
  if (i > 0) {
    const q = palAt(i + D.w)
    d = put(d, lx, ly, c, p.px, q.x, q.y, q.z * m * seen, letterOf(q.w, @seed, t))
  }
  return vec4(d.r, d.g, d.b, d.a)
})

const veil = shapes({ count: 4, cover: 1, draw: 'strip' }, vertex => {
  const c = cellSize(), l = composer.x * size.x - c * 2, r = composer.z * size.x + c * 2
  if (live.veil < 0.01 || live.chat < 0.01) return { hide: true }
  return { at: vec2((mod(vertex, 2) > 0.5 ? r : l) / size.x * 2 - 1, floor(vertex / 2) * 2 - 1) }
}, p => {
  const c = cellSize(), l = composer.x * size.x - c * 2, r = composer.z * size.x + c * 2
  const k = live.veil * live.chat * clamp(min(p.point.x - l, r - p.point.x) / c, 0, 1)
  return vec4(redOf(@bg) / 255 * k, greenOf(@bg) / 255 * k, blueOf(@bg) / 255 * k, k)
})

export default shader({ fps: 30, passes: [clock, @passes field, ground, sprites, veil] })
