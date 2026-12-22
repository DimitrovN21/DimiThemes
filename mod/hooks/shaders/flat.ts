// The five colour themes: what their stylesheets laid over the window, drawn behind it, with the same reactions.
// Hand-written, unlike its neighbours. look: 0 Sunset Cloud, 1 Sakura, 2 Terminal, 3 Night Sea, 4 Old Paper
import { abs, clamp, cos, exp, floor, int, max, min, mod, picture, PI, shader, sin, size, sqrt, table, time, unsigned, values, vec4 } from 'claude-code/shader'

const live = values({ look: [0, 4], thinking: [0, 1], waiting: [0, 1], tool: [0, 1], error: [0, 1], done: [0, 1] })

type Colour = { r: number; g: number; b: number }
const hex = (c: number): Colour => ({ r: floor(c / 65536) / 255, g: mod(floor(c / 256), 256) / 255, b: mod(c, 256) / 255 })
const over = (d: Colour, c: Colour, a: number): Colour => ({ r: d.r * (1 - a) + c.r * a, g: d.g * (1 - a) + c.g * a, b: d.b * (1 - a) + c.b * a })
const screen = (d: Colour, c: Colour, a: number): Colour => ({ r: d.r + a * c.r * (1 - d.r), g: d.g + a * c.g * (1 - d.g), b: d.b + a * c.b * (1 - d.b) })
const multiply = (d: Colour, c: Colour, a: number): Colour => ({ r: d.r * (1 - a + a * c.r), g: d.g * (1 - a + a * c.g), b: d.b * (1 - a + a * c.b) })
const hypot = (x: number, y: number) => sqrt(x * x + y * y)
const wave = (secs: number) => 0.5 - 0.5 * cos(time * PI / secs) // there and back, `secs` each way
// a radial-gradient's fade: full at 0, gone at `end`
const fade = (x: number, y: number, rx: number, ry: number, end: number) => clamp(1 - hypot(x / rx, y / ry) / end, 0, 1)
// "ellipse at center", clear up to `from`, whole at the corners
const edge = (X: number, Y: number, from: number) => clamp((hypot((X - size.x / 2) / (size.x * 0.70711), (Y - size.y / 2) / (size.y * 0.70711)) - from) / (1 - from), 0, 1)
// box-shadow: inset 0 0 80px
const rim = (X: number, Y: number) => { const d = min(min(X, size.x - X), min(Y, size.y - Y)) / 40; return 0.5 * exp(-d * d) }
const hash = (x: number, y: number) => { const h = int(int(int(x) * int(374761393)) ^ int(int(y) * int(668265263))); const k = int(int(h ^ (h >>> 13)) * int(1274126177)); return unsigned(int(k ^ (k >>> 16))) / 4294967296 }

// x, y, long radius, degrees; the last two of the first sheet and of the second are the darker pink
const PETALS = table([[40, 60, 7, 30], [210, 30, 6, -20], [330, 150, 8, 60], [120, 230, 6, 10], [280, 320, 7, -45], [60, 360, 5, 75], [170, 130, 5, 40], [370, 260, 5, -30]])
const FLURRY = table([[70, 20, 6, -35], [250, 90, 7, 25], [30, 170, 5, 50], [180, 210, 6, -10], [130, 80, 5, 65], [280, 270, 4, -55]])
const petal = (x: number, y: number, r: number, deg: number, px: number) => {
  const a = deg * PI / 180, u = x * cos(a) + y * sin(a), v = y * cos(a) - x * sin(a)
  return clamp(0.5 + (1 - hypot(u / r, v / (r * 0.57))) * r * 0.57 / px, 0, 1)
}
const STARS = table([[30, 40, 1.5, 0], [120, 150, 1, 0], [210, 80, 1.5, 1], [260, 220, 1, 0], [80, 260, 2, 2], [170, 290, 1, 1]])

export default shader({ fps: 30, passes: [picture(p => {
  const X = p.point.x, Y = size.y - p.point.y, W = size.x, H = size.y, look = floor(live.look + 0.5), thinking = live.thinking, waiting = live.waiting
  let d = hex(0x2b2030)
  if (look < 1) {
    d = screen(d, hex(0xff8a6b), fade(X - W / 2, Y - H * 1.15, W * 1.2, H * 0.55, 0.65) * 0.28 * (0.8 + 0.2 * live.tool) * (1 - max(live.error, live.done)))
    d = screen(d, hex(0xff4646), fade(X - W / 2, Y - H * 1.15, W * 1.2, H * 0.55, 0.65) * 0.28 * live.error)
    d = screen(d, hex(0xffc878), fade(X - W / 2, Y - H * 1.15, W * 1.2, H * 0.6, 0.7) * 0.4 * live.done)
    const x = mod(X - time * 600 / 90, 600), y = mod(Y, 560)
    const cloud = max(fade(x - 120, y - 90, 90, 34, 1), max(fade(x - 420, y - 260, 130, 40, 1), fade(x - 300, y - 470, 70, 26, 1)))
    d = screen(d, hex(0xf7e8e2), cloud * 0.1)
    d = screen(d, hex(0xffaa6e), fade(X - W / 2, Y - H * 1.08, W * 0.8, H * 0.45, 0.7) * 0.35 * thinking * (0.3 + 0.7 * wave(3)))
    d = over(d, hex(0xbe78ff), rim(X, Y) * 0.6 * waiting * (0.3 + 0.7 * wave(1.5)))
  } else if (look < 2) {
    d = hex(0xfff4f6)
    const x = mod(X, 400), y = mod(Y - time * 400 / 22, 400), x2 = mod(X, 300), y2 = mod(Y - time * 300 / 8, 300)
    let pale = 0, deep = 0, pale2 = 0, deep2 = 0
    for (let i = 0; i < 8; i++) { const q = PETALS.at(i), k = petal(x - q.x, y - q.y, q.z, q.w, p.px); if (i < 6) pale = max(pale, k); else deep = max(deep, k) }
    for (let i = 0; i < 6; i++) { const q = FLURRY.at(i), k = petal(x2 - q.x, y2 - q.y, q.z, q.w, p.px); if (i < 4) pale2 = max(pale2, k); else deep2 = max(deep2, k) }
    const a = 0.5 + 0.4 * live.done
    d = over(over(d, hex(0xf4a6bd), pale * a), hex(0xe0567f), deep * 0.6 * a)
    d = over(over(d, hex(0xf4a6bd), pale2 * 0.65 * thinking), hex(0xe0567f), deep2 * 0.36 * thinking)
    d = over(d, hex(0xf4a6bd), 0.5 * clamp(1 - Y / 140, 0, 1) * live.tool)
    d = over(d, hex(0xe0567f), 0.32 * edge(X, Y, 0.55) * live.error)
    d = over(d, hex(0xe0567f), rim(X, Y) * 0.64 * waiting * (0.35 + 0.65 * wave(1.8)))
  } else if (look < 3) {
    d = hex(0x0a110c)
    d = over(d, hex(0x000000), (mod(floor(Y), 3) > 1.5 ? 0.22 : 0) * (1 - 0.15 * wave(3)))
    d = over(d, hex(0x000000), 0.55 * edge(X, Y, 0.62) * (1 - max(live.error, live.done)))
    d = over(over(d, hex(0xff3232), 0.4 * edge(X, Y, 0.5) * live.error), hex(0x39e87a), 0.3 * edge(X, Y, 0.5) * live.done)
    const s = (Y + 140 - mod(time / 2.6, 1) * (H + 140)) / 140
    d = over(d, hex(0x39e87a), s >= 0 && s < 1 ? (s < 0.8 ? s * 0.1 : 0.08 + (s - 0.8) * 0.6) * thinking : 0)
    d = over(d, hex(0xffbe3c), rim(X, Y) * 0.7 * waiting * (0.4 + 0.6 * wave(1.4)))
  } else if (look < 4) {
    d = hex(0x0f1a2c)
    const x = mod(X, 300), y = mod(Y, 300), a = max(0.3 + 0.25 * wave(4), 0.9 * live.done)
    for (let i = 0; i < 6; i++) { const q = STARS.at(i); d = over(d, q.w < 1 ? hex(0xdce6fa) : q.w < 2 ? hex(0x9cc8ff) : hex(0xffffff), clamp(1.25 - hypot(x - q.x, y - q.y) / q.z, 0, 1) * a) }
    const tall = 46 + 14 * live.tool, s = mod(X + time * 400 / 14, 200) / 100, f = s < 1 ? s : s - 1, crest = 22 - 32 * f * (1 - f) * (s < 1 ? 1 : -1)
    const sea = clamp((Y - (H - tall) - crest * tall / 46) / p.px + 0.5, 0, 1) * (0.35 + 0.25 * max(live.tool, live.error))
    d = over(over(d, hex(0x5aaeff), sea * (1 - live.error)), hex(0xff5a6e), sea * live.error)
    const run = mod(time / 3.2, 1) / 0.45, sx = X - W * 0.1 - 80 - run * W * 0.6, sy = Y - H * 0.12 - run * W * 0.2, u = sx * 0.95106 + sy * 0.30902, v = sy * 0.95106 - sx * 0.30902
    d = over(d, hex(0xdce6fa), run < 1 && abs(v) < 1 && abs(u) < 80 ? (u + 80) / 160 * 0.81 * min(run * 4.5, 1 - run) * thinking : 0)
    d = over(d, hex(0x5aaeff), rim(X, Y) * 0.7 * waiting * (0.35 + 0.65 * wave(1.5)))
  } else {
    d = hex(0xf2e9d6)
    const x = floor(mod(X, 240)), y = floor(mod(Y, 240)), grain = 0.275 + 0.08 * (0.6 * hash(x, y) + 0.4 * hash(floor(x / 2), floor(y / 2)) - 0.5)
    // (the old filter's .55 .42 .28, which it took as linear light)
    d = multiply(d, { r: 0.767, g: 0.682, b: 0.566 }, grain * (0.35 + 0.2 * live.tool))
    d = multiply(d, hex(0x8c5f32), 0.28 * edge(X, Y, 0.6) * (1 - live.error))
    d = multiply(d, hex(0xaa281e), 0.35 * edge(X, Y, 0.5) * live.error)
    const k = mod(time / 2.8, 1), pen = min(k / 0.8, 1), ink = Y < 2 && X < W * pen * pen * (3 - 2 * pen) ? 0.55 * min((1 - k) * 5, 1) : 0
    d = over(d, hex(0x3a2f22), ink * thinking)
    d = over(d, hex(0xa5281e), rim(X, Y) * 0.56 * waiting * (0.35 + 0.65 * wave(1.8)))
  }
  return vec4(d.r, d.g, d.b, 1)
})] })
