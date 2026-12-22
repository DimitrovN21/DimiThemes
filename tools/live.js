// Each old scene for the shader: its art (run here, after its legacy file), then its cells and where its sprites are.
// == moonlit
[26, 22, 24, 18].forEach((w, i) => art('cloud' + i, [cloudArt(w)], NIGHT, { halo: '#8ea2e6' }))
art('metR', [METEORS[0]], METEOR_PALS[0]); art('metL', [METEORS[1]], METEOR_PALS[1])
opt({ count: 5, cover: .5 })
// --
const cell = (x, y, cols, rows, t) => {
  const mx = round(cols * .74), my = round(rows * .22), d1 = hypot(x - mx, y - my), d2 = hypot(x - mx - 3.4, y - my + 1.8)
  if (d1 <= 6.5 && d2 > 5.525) return tileOf('#d9c98f', '#3a3524', .9)
  if (d1 <= 8.1 && d2 > 6.125 && hash(x, y, 5) < .45) return loose('#d9c98f', .25 + .15 * sin(t * 2 + x))
  return twinkle(x, y, t, '#dbe2f5', .014)
}
// --
const CLOUD = table([[.08, .14, 26, .6], [.55, .36, 22, .45], [.3, .6, 24, .5], [.85, .8, 18, .7]])
const stamp = (i, cols, rows, t) => {
  if (i < 1) {
    const k = floor(t / 12), p = (t - k * 12) / 1.5, left = hash(k, 3, 0) < .5, run = 26 * p
    if (p >= 1) return gone()
    const hx = cols * (.25 + .5 * hash(k, 1, 0)) + (left ? -run : run), hy = rows * (.05 + .25 * hash(k, 2, 0)) + run * .5
    return put1(left ? hx : hx - 7, hy - 3, sin(PI * p), 0, left ? @metL : @metR, 40, 0, 0)
  }
  const c = CLOUD.at(i - 1)
  return put1(drift(cols, c.x, t, c.w, c.z) - c.z / 2, c.y * rows - 3, 1, 0, @cloud0 + i - 1, i - 1, 0, 0)
}
// == clawd
art('spark', [['.']], {}, { glow: ['#d97757', 12] })
art('clawd', CLAWDS, { '#': { bg: '#d97757', fg: '#3b1d12', a: .95 }, o: { bg: '#2a1a14', fg: '#d97757', a: .95 } })
opt({ count: 2, cover: .5 })
// --
const cell = (x, y, cols, rows, t) => {
  const cx = cols * .8, cy = rows * .3
  let cover = 0, lit = 0
  for (let j = 0; j < 4; j++) {
    const dx = x + .25 + mod(j, 2) * .5 - cx, dy = y + .25 + floor(j / 2) * .5 - cy, r = hypot(dx, dy), ang = atan(dy, dx)
    if (r <= 1.2) cover += 1
    else if (r < 14) {
      let hit = 0
      for (let k = 0; k < 11; k++) {
        const turned = mod(abs(ang - (k * PI * 2 / 11 + t * .04)), PI * 2), da = min(turned, PI * 2 - turned)
        if (da < PI / 2) {
          const len = 6.5 + 5 * hash(k, 1, 0) + sin(t * 1.4 + k) * .7, along = r * cos(da), off = r * sin(da)
          if (along <= len && off <= .35 + .55 * pow(max(1 - along / len, 0), .7)) hit = 1
          else if (hit < .5 && along <= len + 1.2 && off <= 1.6) lit = 1
        }
      }
      cover += hit
    }
  }
  if (cover >= 2) return { bg: '#d97757', fg: '#3b1d12', a: (.55 + .1 * cover) * (1 - .35 * min(1, hypot(x + .5 - cx, y + .5 - cy) / 12)), g: -1, low: .6 }
  if (lit > .5) return near(x, y, '#e9a083', .25, .3)
  if (rising(x, y, t, 1.2, .006)) return char(G'.', '#e9a083', .5)
  const s = hash(x, y, 13)
  if (s < .008) return char(SIGNS.at(mod(floor(s * 1000), 8)), '#d97757', .15 + .3 * (.5 + .5 * sin(t * 1.3 + s * 900)))
  return none()
}
const SIGNS = table([G'<', G'>', G'(', G')', G'=', G'$', G'/', G'*'])
// --
const stamp = (i, cols, rows, t) => {
  if (i < 1) return put1(cols * .8 - .5, rows * .3 - .5, 0, 0, @spark, 2, .3 + .05 * sin(t * 1.4), 0)
  const lo = cols * .2, hi = cols * .9 - 9, p = mod(t * 2.2 / (hi - lo), 2)
  return put1(lo + (hi - lo) * (p < 1 ? p : 2 - p), rows - 8, 1, frameOf(2, t, 5, 0), @clawd, 1, 0, 0)
}
// == cloud-drift
art('wisp', [WISP], WISP_PAL)
art('bird', BIRDS, BIRD_PAL)
const SKY = [...FAR, ...NEAR]
SKY.forEach(([s], i) => art('sky' + i, [skyArt(s)], DAY_TOPS, { halo: '#ffffff' }))
mark('rows', SKY.map(([s, x, y, v]) => `[${s}, ${x}, ${y}, ${v}]`).join(', '))
mark('fade', SKY.map(r => r[4]).join(', '))
opt({ count: 20, cover: 1 })
// --
const cell = (x, y, cols, rows, t) => none()
// --
const SKY = table([@rows])
const FADE = table([@fade])
const FLOCK = table([[0, 0], [2, -1], [4, 0], [1.5, 1.5]])
const cloud = (j, cols, rows, t) => {
  const s = SKY.at(j), D = DIR.at(@sky0 + j), w = D.y - 2, h = D.z - 2
  return put1(drift(cols, s.y, t, s.w, w) - w / 2, s.z * rows - h / 2, FADE.at(j), 0, @sky0 + j, s.x, 0, 0)
}
const stamp = (i, cols, rows, t) => {
  if (i < 2) return put1(drift(cols, i < 1 ? .2 : .7, t, i < 1 ? 2.6 : 2.2, 14) - 7, (i < 1 ? .05 : .13) * rows, 1, 0, @wisp, 60 + i, 0, 0)
  if (i < 7) return cloud(i - 2, cols, rows, t)
  if (i < 15) {
    const f = floor((i - 7) / 4), j = mod(i - 7, 4), b = FLOCK.at(j)
    return put1(drift(cols, hash(f, 21, 0), t, 2.4 + f * .4, 6) + b.x, rows * (.25 + .25 * f) + sin(t * .7 + f) * 1.5 + b.y, 1, frameOf(2, t, 3, j * .5), @bird, 20 + f * 4 + j, 0, 0)
  }
  return cloud(i - 10, cols, rows, t)
}
// == fireflies
FLIES.forEach((f, i) => art('fly' + i, [f], FLY_PAL, { glow: ['#cfe86a', 3.4] }))
opt({ count: 18, cover: 1 })
// --
const GRASS = table([G'S', G'X', G't', G'%', G'S'])
const cell = (x, y, cols, rows, t) => {
  const e = hash(x, 7, 0), h = 2 + floor(e * e * 8)
  if (y < rows - h || (y < rows - 1 && hash(x, y, 8) > .75)) return none()
  return char(GRASS.at(shuffle(5, x, y, t * .5)), '#4fb85c', .5 + .45 * (y - rows + h) / h)
}
// --
const stamp = (i, cols, rows, t) => {
  const b = clamp(sin(t * (.6 + .5 * hash(i, 5, 0)) + i * 3) * 1.4 - .2, 0, 1)
  return put1(hash(i, 1, 0) * cols + sin(t * .2 * (1 + hash(i, 2, 0)) + i) * 6 - 1,
    rows * (.08 + .65 * hash(i, 3, 0)) + cos(t * .17 * (1 + hash(i, 4, 0)) + i * 2) * 3.5 - 1, .12 + .88 * b, 0, @fly0 + mod(i, 3), i, .18 + .3 * b, 0)
}
// == jellyfish
JELLY.forEach(([, pal], i) => art('jelly' + i, JELLIES, pal))
opt({ count: 4, cover: .5, passes: '' })
// --
const cell = (x, y, cols, rows, t) => {
  const cx = -cols * .15, cy = -rows * .35, R = rows * .75 + cols * .1, d = hypot(x - cx, y - cy)
  if (abs(d - R) < .55 && mod(atan(y - cy, x - cx) * R - t * 3, 3) < 1) return char(G'o', '#dbe8ff', .55)
  if (abs(d - R - 1.6) < .55 && hash(x, y, 71) < .4) return char(G'~', '#9cc8ff', .35)
  if (rising(x, y, t, .6, .01)) return char(G'.', '#9cc8ff', .35)
  return none()
}
// --
const JELLY = table([[.25, .6, .7], [.82, .9, .95], [.06, .75, .9], [.55, 1.1, .6]])
const stamp = (i, cols, rows, t) => {
  const j = JELLY.at(i), span = rows + 34
  return put1(j.x * cols + sin(t * .35 + i) * 2.5 - 6.5, rows + 4 - mod(t * j.y + i * span / 4, span), j.z, frameOf(2, t, 1.1, i * .5), @jelly0 + i, i, 0, 0)
}
// == honu-lagoon
const T = REEF_THINGS
for (const n of ['weedL', 'weedM', 'weedR', 'star', 'turtle']) art(n, [T[n].art], REEF_PAL, n === 'turtle' ? { shadow: '#0b3d7a' } : {})
REEF_FRAMES.yellow.forEach((p, i) => art('yellow' + i, [p.art], REEF_PAL))
for (const n of ['tang', 'clownA', 'clownB', 'idolA', 'idolB', 'crab']) art(n, [T[n].art], REEF_PAL)
mark('parts', REEF_FRAMES.yellow.map(p => `[${p.dx}, ${p.dy}]`).join(', '))
for (const n of Object.keys(T)) { mark(n + 'C', T[n].c); mark(n + 'R', T[n].r) }
opt({ count: 14, cover: .5, most: 18, tint: -.1, kind: `
// The creatures' other frames: a tail, a fin or some feet moved by a cell. more: which part, +10 turned round, 20 on: a weed
const kindAt = (off, w, h, x, y, frame, more, t) => {
  if (more >= 20) return artAt(off, w, h, x - round(sin(t * 1.2 + y * .45 + (more - 20) * 2) * 1.3 * (h - y) / h), y)
  if (x < 0 || y < 0 || x >= w || y >= h) return 0
  const part = mod(more, 10), X = more >= 10 ? w - 1 - x : x
  const dx = part === 3 ? (frame === 1 || frame === 2 ? -1 : 0) : part === 4 ? (frame === 1 ? 1 : frame === 3 ? -1 : 0) : 0
  const dy = part === 3 ? (frame >= 2 ? 1 : 0) : part === 4 ? 0 : part === 5 ? (frame === 3 ? -1 : 0) : frame === 1 ? -1 : frame === 3 ? 1 : 0
  if (part === 4 && frame === 1 && y < 1) return 0
  if (dx === 0 && dy === 0) return artAt(off, w, h, X, y)
  const picked = (a, b) => (part === 1 ? a < w * .36 : part === 2 ? a >= w * .64 : part === 3 ? b >= h * .64 : part === 4 ? b >= h - 1 : b <= 1)
  if (picked(X - dx, y - dy)) { const k = artAt(off, w, h, X - dx, y - dy); if (k > 0) return k }
  return picked(X, y) ? 0 : artAt(off, w, h, X, y)
}` })
// --
const cell = (x, y, cols, rows, t) => {
  for (let i = 0; i < 9; i++)
    if (x === floor(hash(i, 31, 0) * cols) + round(sin(t + i)) && y === round(rows - mod(t * 1.8 * (1 + hash(i, 32, 0)) + hash(i, 33, 0) * rows, rows + 4))) return char(G'o', '#e8fbff', .65)
  if (rising(x, y, t, .5, .008)) return char(G'.', '#cdeefa', .35)
  if (hash(x, y, 9) < .006) return twinkle(x, y, t, '#e8fbff', .006)
  if (x > cols * .82 && mod(y, 2) < .5 && hash(x, y, 90) < .55) return char(G'-', '#e8fbff', .14)
  return none()
}
// --
const PARTS = table([@parts])
const stamp = (i, cols, rows, t) => {
  const S = sideOf(), X = c => S + c * (cols - S) / 97, Y = r => r * rows / 47
  const swim = (c, w, v) => drift(cols, (X(c) + w / 2 + w) / (cols + w * 2), t, v, w) - w / 2
  const back = (c, w, v) => cols - drift(cols, 1 - (X(c) + w / 2 + w) / (cols + w * 2), t, v, w) - w / 2
  if (i === 0) return put1(X(@weedLC), Y(@weedLR), 1, 0, @weedL, 150, 0, 20)
  if (i === 1) return put1(X(@weedMC), Y(@weedMR), 1, 0, @weedM, 151, 0, 21)
  if (i === 2) return put1(X(@weedRC), Y(@weedRR), 1, 0, @weedR, 152, 0, 22)
  if (i === 3) return put1(X(@starC), Y(@starR), 1, frameOf(4, t, .6, 0), @star, 7, 0, 5)
  if (i === 4) return put1(swim(@turtleC, 25, .8), Y(@turtleR) + sin(t * .6) * .8, 1, frameOf(4, t, 2.2, 0), @turtle, 1, 0, 3)
  if (i < 8) {
    const j = i - 5, p = PARTS.at(j)
    return put1(back(@yellowC, 12, 1.3) + p.x + sin(t * .9 + j * 2) * .8, Y(@yellowR) + p.y + sin(t * 1.1 + j) * .7, 1, frameOf(4, t, 4, j * 1.3), @yellow0 + j, 20 + j, 0, 2)
  }
  if (i === 8) return put1(back(@tangC, 9, 2), Y(@tangR) + sin(t * 1.4) * .5, 1, frameOf(4, t, 5, 0), @tang, 3, 0, 2)
  if (i < 11) {
    const j = i - 9, a = t * .7 + j * 2.2
    return put1(X(j < 1 ? @clownAC : @clownBC) + sin(a) * 2.5, Y(j < 1 ? @clownAR : @clownBR) + sin(t * 1.3 + j) * .6, 1, frameOf(4, t, 5, j * 2), j < 1 ? @clownA : @clownB, 4 + j, 0, cos(a) < 0 ? 11 : 1)
  }
  if (i < 13) {
    const j = i - 11, a = t * .45 + j * 1.7
    return put1(X(j < 1 ? @idolAC : @idolBC) + sin(a) * 1.5, Y(j < 1 ? @idolAR : @idolBR) + sin(t * .8 + j) * .8, 1, frameOf(4, t, 3, j * 2), j < 1 ? @idolA : @idolB, 8 + j, 0, cos(a) > 0 ? 12 : 2)
  }
  return put1(X(@crabC) + sin(t * .9) * 4, Y(@crabR), 1, frameOf(4, t, 6, 0), @crab, 6, 0, 4)
}
// == koi-pond
art('koi', [], CARP_PAL, { shadow: '#0b3430', size: [28, 28] })
opt({ count: 3, cover: 1, passes: 'spine, corner, fish,', seed: 'fish.at(vec2(more * 28 + x, y)).y + k, fish.at(vec2(more * 28 + x, y)).z',
  kind: `const kindAt = (off, w, h, x, y, frame, more, t) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : fish.at(vec2(more * 28 + x, y)).x)` })
// --
const LILIES = table([[.8, .06, 4.2, 2.4], [.95, .14, 6.5, 2], [.99, .42, 5, 2.8], [.01, .55, 5.5, .2], [.2, .97, 4.8, -1.6], [.04, .95, 6.5, -.9], [.97, .95, 5.5, -2.2]])
const lilyAt = (x, y, cols, rows, t) => {
  const S = sideOf(), W = cols - S
  for (let i = 0; i < 2; i++) {
    const fx = i < 1 ? .82 : .18, cx = S + fx * W, cy = (i < 1 ? .08 : .87) * rows, dx = x + .5 - cx, dy = y + .5 - cy, d = hypot(dx, dy)
    if (d < 4) {
      const p = 3.2 * (.55 + .45 * abs(cos(4 * atan(dy, dx) + fx * 9))) * (1 + .07 * sin(t * .8 + fx * 5))
      if (d < .9) return 1
      if (d < p * .55) return 2
      if (d < p) return 3
    }
  }
  for (let i = 0; i < 7; i++) {
    const l = LILIES.at(i), dx = x + .5 - S - l.x * W, dy = y + .5 - l.y * rows, d = hypot(dx, dy)
    if (d <= l.z) {
      const th = atan(dy, dx), off = abs(mod(th - l.w + PI, PI * 2) - PI)
      if (off >= .3 || d <= .4) {
        if (d > l.z - .8) return 4
        const spoke = abs(mod((th - l.w) * 11 / (PI * 2), 1) - .5)
        return d < .8 || (d > 1.2 && spoke > .5 - .35 / d) ? 5 : 6
      }
    }
  }
  return 0
}
const WEED = table([G'a', G'b', G'c', G'd', G'e', G'g', G'h', G'k', G'm', G'n', G'o', G'p', G'q', G't', G'u', G'_', G'.', G'*'])
const cell = (x, y, cols, rows, t) => {
  const l = lilyAt(x, y, cols, rows, t)
  if (l === 1) return tileOf('#f6d03f', '#7a5a08', .97)
  if (l === 2) return tileOf('#f9c3da', '#a2466e', .95)
  if (l === 3) return tileOf('#f28bb8', '#8a2d55', .95)
  if (l === 4) return tileOf('#3f7a31', '#1d3d15', .93)
  if (l === 5) return tileOf('#86c066', '#3a6a2a', .93)
  if (l === 6) return tileOf('#5c9a43', '#2c5520', .93)
  if (lilyAt(x - 1, y - 1, cols, rows, t) > 0) return { bg: '#0b3430', fg: 0, a: .35, g: 0, low: 0 }
  if (hash(x - floor(t * .3), y + floor(t * .12), 77) < .004) return tileOf('#f4b6cc', '#8a2d55', .85)
  const S = sideOf()
  for (let i = 0; i < 5; i++) {
    const rr = mod(t * 1.6 + i * 3.7, 10), d = hypot(x - (S + hash(i, 61, 0) * (cols - S)), y - hash(i, 62, 0) * rows)
    if ((abs(d - rr) < .5 || abs(d - rr + 2.2) < .5) && hash(x, y, 63) < .7) return char(G'o', '#d6f1e8', .4 * (1 - rr / 10))
  }
  const deep = ell(x, y, S + (cols - S) * .5, rows * .45, (cols - S) * .2, rows * .28)
  if (deep < 1) return { bg: '#0d3a38', fg: 0, a: .45 * (1 - deep), g: 0, low: 0 }
  if (hash(x, y, 71) < .03) return char(WEED.at(floor(hash(x, y, 72) * 18)), '#cfeee6', .2)
  return twinkle(x, y, t, '#e8fbf6', .004)
}
// The koi bend: 21 places along each one's path, a buffer of the cells they cover, and the cells drawn as any sprite
const LOOPS = table([[.74, .3, .15, .17], [.26, .42, .13, .24], [.56, .66, .2, .12]])
const wayX = (i, s) => sideOf() + (colsOf() - sideOf()) * (LOOPS.at(i).x + LOOPS.at(i).z * cos(s * (i < 1 ? 1 : -1) + i * 2))
const wayY = (i, s) => rowsOf() * (LOOPS.at(i).y + LOOPS.at(i).w * sin(s * (i < 1 ? 1 : -1) + i * 2))
const girth = () => clamp((colsOf() - sideOf()) / 90, .5, .75)
const spine = buffer({ size: [21, 3], float: 32, filter: 'nearest' }, p => {
  const k = floor(p.cell.x), i = floor(p.cell.y), z = girth()
  let s = now() * (.06 + i * .01)
  for (let n = 0; n < 20; n++) if (n < k) {
    const guess = z / max(hypot(wayX(i, s + .005) - wayX(i, s - .005), wayY(i, s + .005) - wayY(i, s - .005)) / .01, 1), at = s - guess / 2
    s -= z / max(hypot(wayX(i, at + .005) - wayX(i, at - .005), wayY(i, at + .005) - wayY(i, at - .005)) / .01, 1)
  }
  return vec4(wayX(i, s), wayY(i, s), 0, 1)
})
const corner = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, p => {
  let x = 9999, y = 9999
  for (let j = 0; j < 21; j++) { const q = spine.at(vec2(j, floor(p.cell.x))); x = min(x, q.x); y = min(y, q.y) }
  return vec4(x - 6, y - 6, 0, 1)
})
const GIRTHS = table([1.8, 2.8, 3.4, 3.8, 3.9, 3.9, 3.7, 3.4, 3, 2.6, 2.2, 1.8, 1.4, 1.1, .9, .8])
const SPOTS = table([[2, .6, 1.3, 2], [5.5, 1.6, 1.9, 2], [9.5, -1.3, 1.8, 2], [13, .8, 1.2, 2], [1, 0, 1.5, 2], [3.5, -1.6, 1.9, 3], [6, 1.2, 2.2, 2], [8, 2, 1.6, 3], [10, -1, 2, 2], [12, -.6, 1.6, 3], [14.5, .4, 1.2, 3]])
// kinds, in CARP_PAL's order: 1 w, 2 r, 3 k, 4 g, 5 l, 6 e, 7 f, 8 F, then the darker rim of the first five
const fish = buffer({ size: [84, 28], float: 32, filter: 'nearest' }, p => {
  const i = floor(p.cell.x / 28), from = corner.at(vec2(i, 0)), wx = from.x + p.cell.x - i * 28 + .5, wy = from.y + p.cell.y + .5, z = girth(), t = now()
  let u = 0, best = 9999
  for (let j = 0; j < 21; j++) { const q = spine.at(vec2(j, i)), e = hypot(wx - q.x, wy - q.y); if (e < best) { best = e; u = j } }
  const d = best / z
  if (d > 7) return vec4(0, 0, 0, 1)
  const a = spine.at(vec2(max(0, u - 1), i)), b = spine.at(vec2(min(20, u + 1), i)), o = spine.at(vec2(u, i)), l = max(hypot(a.x - b.x, a.y - b.y), .01)
  const nx = -(a.y - b.y) / l, ny = (a.x - b.x) / l, dx = (wx - o.x) / z, dy = (wy - o.y) / z
  const v = dx * nx + dy * ny - sin(t * 3.2 + i * 2) * 1.3 * max(0, u - 9) / 11, av = abs(v), sx = u + i * 40, sy = round(v * 1.5)
  const as = k => vec4(k, sx, sy, 1)
  const fin = i > 1 ? 8 : 7, wide = u < 16 ? GIRTHS.at(u) : 0
  if (u < 16 && av <= wide && d <= wide + 1) {
    if (u >= 1 && u <= 2 && abs(av - 1.8) < .55) return as(6)
    let kind = i > 1 ? (av < .9 && u > 1 ? 5 : 4) : 1, found = 0
    if (i < 2) for (let n = 0; n < 11; n++) {
      const s = SPOTS.at(n)
      if (found < .5 && (n < 4 ? i < 1 : i > 0) && hypot(u - s.x, v - s.y) < s.z) { kind = s.w; found = 1 }
    }
    return as(av > wide - .8 ? kind + 8 : kind)
  }
  if (u >= 16) {
    const e = u - 16 + (u > 19 ? max(0, dy * nx - dx * ny) : 0)
    if (av <= .7 + min(e, 4.5) * .5 && e <= 4 + av * .8 && !(e > 4 && av < (e - 4) * 1.4 + .5)) return as(fin)
  }
  const paddle = 4.8 + .7 * sin(t * 2.4 + i)
  if (u >= 3 && u <= 8 && ell(u, av, 5.5, paddle, 2.2, 1.6) <= 1) return as(fin)
  if (u >= 9 && u <= 12 && ell(u, av, 10.5, 3, 1.3, 1.1) <= 1) return as(fin)
  return vec4(0, 0, 0, 1)
})
// --
const stamp = (i, cols, rows, t) => { const c = corner.at(vec2(i, 0)); return put1(c.x, c.y, 1, 0, @koi, i, 0, i) }
// == lantern-night
art('far', LANTERN_ARTS[0], LANTERN_PAL, { glow: ['#ffb347', 4] }); art('near', LANTERN_ARTS[1], LANTERN_PAL, { glow: ['#ffb347', 7] })
opt({ count: 9, cover: 1 })
// --
const cell = (x, y, cols, rows, t) => {
  const bank = round(rows * .3), roof = bank - 1 - floor(2.6 * (.5 + .5 * sin(x * .21)) + hash(floor(x / 3), 7, 0) * 2.2)
  if (y < roof) return twinkle(x, y, t, '#fff1cf', .012)
  if (y < bank) {
    const s = sin(t * .7 + x)
    return y < bank - 1 && hash(x, y, 41) < .07 ? tileOf('#f2b65a', '#6a3a0c', .55 + .3 * s * s) : tileOf('#04070e', '#131c30', .97)
  }
  if (y < bank + 4 && hash(x, bank - 2, 41) < .07 && hash(x, y + floor(t * 2), 43) < .55) return char(G'|', '#f2b65a', .35 * (1 - (y - bank) / 4))
  if (hash(floor(x / 4 + t * .25 * (1 + mod(y, 3) * .3)), y, 45) < .07) return char(mod(x + y, 2) > .5 ? G'~' : G'-', '#8fb0d6', .16)
  return none()
}
// --
const LANTERNS = table([[.05, .1, .12], [.4, .05, .1], [.75, .18, .14], [.2, .35, .2], [.6, .42, .18], [.9, .3, .22], [.12, .72, .3], [.5, .85, .26], [.82, .68, .32]])
const stamp = (i, cols, rows, t) => {
  const l = LANTERNS.at(i), big = l.y > .5
  return put1(drift(cols, l.x, t, l.z, big ? 8 : 5), rows * .3 + 1 + l.y * (rows * .7 - 16) + sin(t * .8 + i * 2) * .5, .7 + .3 * l.y, frameOf(6, t, 2.2, i * 1.7), big ? @near : @far, 60 + i, big ? .42 : .28, 0)
}
// == neon-rain
SIGNS.forEach((s, i) => art('sign' + i, s.arts, s.pal, { glow: [s.c, 6] }))
WALKERS.forEach((w, i) => art('walk' + i, WALK, w[3]))
art('bolt', [-1, 0, 1, 2, 3, 4, 5, 6].map(boltArt), BOLT_PAL, { glow: ['#a9bcff', 16] })
opt({ count: 5, cover: .5, passes: 'city, signs,' })
// --
// The houses, worked out once a column: how tall, first and last column, which one. Row 0 near, row 1 far
const city = buffer({ size: [256, 2], float: 32, filter: 'nearest' }, p => {
  const x = floor(p.cell.x), far = p.cell.y > .9, cols = colsOf(), rows = rowsOf(), S = sideOf(), mid = S + (cols - S) / 2, half = max(1, (cols - S) / 2), seed = far ? 5 : 1
  let from = 0, x0 = 0, w0 = 0, b0 = 0, found = 0
  for (let b = 0; b < 64; b++) if (found < .5) {
    const w = 4 + floor(hash(b, seed, 0) * 5)
    if (x < from + w) { x0 = from; w0 = w; b0 = b; found = 1 }
    from += w
  }
  if (found < .5) return vec4(0, 0, 0, 0)
  const e = min(1, abs(x0 + w0 / 2 - mid) / half)
  return vec4(round(rows * ((far ? .16 : .08) + (far ? .48 : .52) * pow(e, far ? 1.4 : 2) * (.6 + .4 * hash(b0, seed + 1, 0)))), x0, x0 + w0 - 1, b0)
})
const signs = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const i = floor(p.cell.x), cols = colsOf(), S = sideOf(), W = cols - S, from = floor(S + (i > 0 ? W * .7 : 0)), to = i > 0 ? cols : S + W * .3
  let h = -1, x0 = 0, x1 = 0
  for (let n = 0; n < 64; n++) if (from + n < to) { const c = city.at(vec2(from + n, 0)); if (c.x > h) { h = c.x; x0 = c.y; x1 = c.z } }
  return vec4(h, x0, x1, 1)
})
const rain = (x, y, t) => {
  const q = floor(y - t * 11), m = mod(q, 3)
  return m < 2 && hash(floor(x + y * .3), floor(q / 3), 27) < .09 ? char(G'/', '#a9c4f0', m > .5 ? .6 : .28) : none()
}
const street = (x, y, t) => {
  if (y < 1) return char(G'_', '#3a4570', .55)
  if (hash(x, y, 40 + floor(t * 3)) < .025) return char(G'o', '#a9c4f0', .5)
  if (hash(x, floor(t * 1.5) + y, 41) < .12) { const s = floor(hash(x, 42, 0) * 3); return char(y < 2 ? G'|' : G'~', s < 1 ? '#ff5fa2' : s < 2 ? '#4fe3ff' : '#f3c56b', .28) }
  return none()
}
const cell = (x, y, cols, rows, t) => {
  const ground = rows - 3
  if (y >= ground) return street(x, y - ground, t)
  const n = city.at(vec2(x, 0)), top = ground - n.x
  if (y >= top) {
    if (y === top) return tileOf('#2a3358', '#3a4570', .95)
    if (x > n.y && x < n.z && mod(x - n.y, 2) > .5 && mod(ground - y, 2) < .5 && y > top + 1) {
      const lit = (hash(x, y, 21) < .45 ? 1 : 0) !== (hash(x, y, 22 + floor(t / 7 + hash(x, y, 24) * 7)) < .08 ? 1 : 0), s = hash(x, y, 23)
      if (!lit) return tileOf('#232b4e', '#323c64', .95)
      return s < .6 ? tileOf('#f3c56b', '#6a4a10', .85) : s < .85 ? tileOf('#ffe2a0', '#7a5a18', .85) : tileOf('#8fd3ff', '#1d4a6a', .75)
    }
    return tileOf('#1b2242', '#2b355a', .95)
  }
  if (y === top - 1 && x === floor((n.y + n.z) / 2) && hash(n.w, 31, 0) < .35) return char(G'*', '#ff4d5e', sin(t * 2.5 + n.w) > .3 ? .95 : .2)
  const f = city.at(vec2(x, 1))
  if (y >= ground - f.x) return f.z - f.y > 2 && mod(x - f.y, 2) > .5 && mod(ground - y, 3) < .5 && hash(x, y, 25) < .3 ? tileOf('#6a5a3a', '#2a2416', .5) : tileOf('#121730', '#1b2140', .75)
  return rain(x, y, t)
}
// --
const stamp = (i, cols, rows, t) => {
  const S = sideOf(), W = cols - S, ground = rows - 3
  if (i < 1) { // one flash where there were two close together: the app stops a scene that flickers
    const k = live.error > .5 ? -1 : floor(t / 23)
    if (live.error < .5 && t - k * 23 > .32) return gone()
    return put1(S + W * (hash(k, 62, 0) < .5 ? .06 + .14 * hash(k, 63, 0) : .78 + .14 * hash(k, 63, 0)), rows * .03, 1, mod(k + 1, 8), @bolt, 80, .45, 0)
  }
  if (i < 3) {
    const j = i - 1, s = signs.at(vec2(j, 0)), k = floor(t * 4)
    if (s.x < 10) return gone()
    const a = mod(t + j * 4.5, 9) < .3 ? .3 : 1
    return put1(j > 0 ? s.y - 2 : s.z, ground - s.x + 2, a, hash(k, j, 51) < .1 ? 1 + floor(hash(k, j, 52) * 5) : 0, @sign0 + j, 70 + j, .35 * a, 0)
  }
  const left = i > 3, run = drift(cols, left ? .98 : .97, t, left ? 1.1 : 1.5, 7)
  return put1((left ? cols - run : run) - 3.5, rows - 11, 1, frameOf(2, t, 3, i - 3), @walk0 + i - 3, 87 + i, 0, 0)
}
// == sakura-dusk
art('left', BRANCHES, BRANCH_PAL, { halo: '#f7a8c4', glow: ['#f7a8c4', 5] }); art('right', BRANCHES_R, BRANCH_PAL, { halo: '#f7a8c4', glow: ['#f7a8c4', 5] })
art('petal', [['Pp'], ['P.'], ['pP'], ['.P']], PETAL_PAL)
opt({ count: 42, cover: .5 })
// --
const cell = (x, y, cols, rows, t) => {
  const hill = rows - 3 - round(2.5 * (.5 + .5 * sin(x * .09 + 1)) + 1.5 * (.5 + .5 * sin(x * .23))), d = hypot((x - cols * .8) * .5, y - hill - 1)
  if (y >= hill) return hash(x, y, 21) < .05 ? char(G'.', '#f7a8c4', .45) : tileOf('#1a1222', '#2c1d34', .96)
  if (d < 4) return { bg: '#ffb48a', fg: '#c0603a', a: .75, g: -1, low: .3 }
  if (d < 6 && hash(x, y, 22) < .4) return loose('#ffb48a', .25 + .15 * sin(t + x))
  if (y < rows * .45) return twinkle(x, y, t, '#f3dcef', .012)
  return rising(x, y, -t, .6, .006) ? char(G'.', '#ffd6e4', .25) : none()
}
// --
const stamp = (n, cols, rows, t) => {
  if (n < 2) return put1(n < 1 ? 0 : cols - 28, sin(t * .5 + n * 2) * .4, 1, frameOf(3, t, 1.4, n), n < 1 ? @left : @right, n + 1, .16, 0)
  const i = n - 2
  if (i >= round(8 + cols / 8)) return gone()
  const v = .8 + 1.2 * hash(i, 1, 0), span = rows + 4, y = mod(hash(i, 2, 0) * span + t * v, span) - 2
  return put1(cols * ((hash(i, 3, 0) < .5 ? .02 : .68) + .3 * hash(i, 5, 0)) + y * .35 + sin(t * .9 + i) * 3, y, .35 + .6 * hash(i, 4, 0), frameOf(4, t, 2 + 2 * hash(i, 6, 0), i), @petal, 10 + i, 0, 0)
}
// == snow-cabin
art('cabin', CABIN_ARTS, CABIN_PAL, { shadow: '#0a1020', glow: ['#ffb85c', 7] })
art('pine', PINES.map(p => p), PINE_PAL, { halo: '#dfe8f6' })
opt({ count: 5, cover: .5 })
// --
const groundAt = (x, rows) => round(rows * .84 + sin(x * .09) * 1.2)
const peak = (x, cols, rows) => max(max(0, rows * .34 - abs(x - cols * .1) * .9), max(rows * .26 - abs(x - cols * .24) * 1.1, max(rows * .38 - abs(x - cols * .9) * .85, rows * .22 - abs(x - cols * .74) * 1.2)))
const cell = (x, y, cols, rows, t) => {
  const land = groundAt(x, rows), high = peak(x, cols, rows), ridge = round(rows * .84 - high)
  if (y >= land) { const s = sin(t * 2 + x * 7); return hash(x, y, 21) < .02 ? char(G'*', '#ffffff', .3 + .5 * s * s) : tileOf('#3d4d6e', '#56688c', .85) }
  if (y >= ridge) return y < ridge + 2 + hash(x, 13, 0) * 2 && high > 6 ? tileOf('#b8c7df', '#8195b8', .7) : tileOf('#18233d', '#222f4d', .9)
  const cx = round(cols * .05), dy = groundAt(cx + 9, rows) - 9 - y
  if (dy > 0 && dy < 12) {
    const mid = cx + 12.5 + sin(t * .8 - dy * .5) * 1.2 + dy * .45
    if (abs(x - mid) <= 1 + dy * .12 && hash(x, floor(y + t * 1.6), 17) < .55) return char(dy < 4 ? G'o' : G'~', '#c9d3e6', .4 * (1 - dy / 12))
  }
  const fall = (v, odds, seed) => hash(x + round(sin(y * .3 + t * .5 + seed) * 1.5), floor(y - t * v), seed) < odds
  if (fall(3.2, .012, 31)) return char(G'*', '#ffffff', .7)
  if (fall(1.6, .02, 33)) return char(G'.', '#dfe8f6', .45)
  return y < rows * .45 ? twinkle(x, y, t, '#e6edf8', .01) : none()
}
// --
const TREES = table([[.34, 1], [.78, .7], [.86, 1], [.94, .8]])
const stamp = (i, cols, rows, t) => {
  if (i < 1) { const x = round(cols * .05); return put1(x, groundAt(x + 9, rows) - 10, 1, frameOf(2, t, 1.6, 0), @cabin, 1, .32 + .06 * sin(t * 3), 0) }
  const f = TREES.at(i - 1), x = round(cols * f.x)
  return put1(x, groundAt(x + 4, rows) - 11 + round((1 - f.y) * 3), .6 + .4 * f.y, frameOf(4, t, .8, (i - 1) * 1.3), @pine, 9 + i, 0, 0)
}
// == star-voyage
art('starR', [STREAKS[0]], STREAK_PALS[0], { glow: ['#ffd1ea', 5] }); art('starL', [STREAKS[1]], STREAK_PALS[1], { glow: ['#ffd1ea', 5] })
art('halo', [['.']], {}, { glow: ['#9b5fd6', .01] })
art('moon', [MOON], MOON_PAL, { shadow: '#05040d', halo: '#c9cde0' })
art('rocket', ROCKET, ROCKET_PAL, { shadow: '#05040d', glow: ['#ffb347', 5] })
opt({ count: 4, cover: .5, grow: true })
// --
const BANDS = table(['#7a4cc2', '#9b5fd6', '#c76fd0', '#8a55c8', '#6a3fae'])
const wide = cols => clamp(cols * .065, 4, 9)
const rocketX = (cols, t) => drift(cols, .3, t, 4, 13)
const cell = (x, y, cols, rows, t) => {
  const R = wide(cols), dx = x + .5 - cols * .84, dy = y + .5 - rows * .32, d = hypot(dx, dy), ring = ell(dx, dy, 0, dx * .12, R * 2.1, R * .5), on = ring > .78 && ring < 1.05
  if (on && (dy + dx * .12 > 0 || d > R)) { const a = .55 + .25 * sin(dx * .6 - t * 1.5); return { bg: '#e6c9ff', fg: '#5a3a80', a: d > R ? a * .8 : a, g: -1, low: .45 } }
  if (d <= R) {
    const band = BANDS.at(mod(floor((dy / R + 1) * 2.5 + .4 * sin(dx * .5 + t * .3)), 5))
    return { bg: shade(band, clamp((-dx - dy) / (R * 1.6), -.55, .25)), fg: shade(band, -.6), a: .92, g: -1, low: .5 }
  }
  if (on || d <= R + 1.5) return near(x, y, '#c9a6ff', .22, .35)
  const back = rocketX(cols, t) - 6.5 - x
  if (back > 0 && back < 16) {
    const ty = rows * .12 + 1.5 * sin((t - back / 4) * .9) + 2
    if (abs(y - ty) < .7 && hash(x, y, floor(t * 5)) < .55 - back * .025) return char(back < 5 ? G'o' : G'.', back < 5 ? '#ffb347' : '#ffd1ea', .6 * (1 - back / 16))
  }
  if (hash(floor(x + t * .8), y, 17) < .004) return char(G'.', '#9aa6d8', .35)
  return twinkle(x, y, t, '#e6ecff', .018)
}
// --
const stamp = (i, cols, rows, t) => {
  const R = wide(cols), cx = cols * .84, cy = rows * .32
  if (i < 1) {
    const k = floor(t / 9), p = (t - k * 9) / 1.3, left = hash(k, 3, 0) < .5, run = 24 * p
    if (p >= 1) return gone()
    return put1(cols * (.2 + .6 * hash(k, 1, 0)) + (left ? -run : run - 7), rows * (.3 + .3 * hash(k, 2, 0)) + run * .5 - 3, sin(PI * p), 0, left ? @starL : @starR, 40, .3 * sin(PI * p), 0)
  }
  if (i < 2) return put1(cx - .5, cy - .5, 0, 0, @halo, 1, .22, R * 2.2)
  if (i < 3) {
    const m = t * .35, ox = cos(m) * R * 2.8
    if (sin(m) < 0 && abs(ox) < R + 2) return gone()
    return put1(cx + ox - 2, cy + sin(m) * R * .9 - 1.5, 1, 0, @moon, 2, 0, 0)
  }
  return put1(rocketX(cols, t) - 6.5, rows * .12 + 1.5 * sin(t * .9), 1, frameOf(3, t, 8, 0), @rocket, 3, .3 + .1 * sin(t * 13), 0)
}
