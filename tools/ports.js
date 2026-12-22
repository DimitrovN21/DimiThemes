// How each old scene moves, said in CSS. Each part runs after its legacy file, in the same scope.
// == moonlit
add(still())
CLOUDS.forEach(([fx, fy, w, v], i) => add(at(-w / 2, fy * rows - 3, drifting(fx, v, w, sprite(cloudArt(w), NIGHT, { halo: '#8ea2e6', seed: i * 997 })))))
add(at(24, 5, dash(26, 13, 1.5, 24, 14, sprite(METEORS[0], METEOR_PALS[0]))))
add(at(58, 9, dash(-26, 13, 1.5, 24, 2, sprite(METEORS[1], METEOR_PALS[1]))))
// == clawd
const cx = cols * .8, cy = rows * .3
const spark = (c, x, y) => Math.hypot(x - cx, y - cy) < 15 && (c.bg || !'<>()=$/*'.includes(c.ch ?? ' '))
add(sheet(.006, 11, { ch: '.', fg: '#e9a083', a: .5 }, 0, -1.2))
add(still((c, x, y) => !spark(c, x, y)))
add(pulse(.75, 2.2, 0, glow(cx, cy, 12, '#d97757', .35)))
{
  const rays = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const c = scene.cell(x, y, cols, rows, 0)
    if (c && c.ch !== '.' && spark(c, x, y)) rays.push([x - cx + .5, y - cy + .5, c])
  }
  key('turn', 'to{transform:rotate(360deg)}')
  add(at(cx - .5, cy - .5, g(cells(rays), 'turn 157s linear infinite')))
}
{
  const lo = cols * .2, hi = cols * .9 - 9
  key('walk', `from{transform:translate(${n2(lo)}px,0)}to{transform:translate(${n2(hi)}px,0)}`)
  const pal = { '#': { bg: '#d97757', fg: '#3b1d12', a: .95 }, o: { bg: '#2a1a14', fg: '#d97757', a: .95 } }
  add(at(0, rows - 8, g(frames(CLAWDS.map(a => sprite(a, pal)), 5), `walk ${n2((hi - lo) / 2.2)}s linear infinite alternate`, `transform="translate(${n2(lo)} 0)"`)))
}
// == cloud-drift
const cloud = ([seed, fx, fy, v, a]) => {
  const art = skyArt(seed), w = art[0].length
  add(at(-w / 2, fy * rows - art.length / 2, drifting(fx, v, w, fade(a, sprite(art, DAY_TOPS, { halo: '#ffffff', seed: seed * 997 })))))
}
CIRRUS.forEach(([fx, fy, v]) => add(at(-7, fy * rows, drifting(fx, v, 14, sprite(WISP, WISP_PAL)))))
FAR.forEach(cloud)
for (const f of [0, 1]) add(at(0, rows * (.25 + .25 * f), drifting(hash(f, 21), 2.4 + f * .4, 6, swing(0, 1.5, .7, f,
  FLOCK.map(([x, y], j) => at(x, y, frames(BIRDS.map(b => sprite(b, BIRD_PAL)), 3, j * .5))).join('')))))
NEAR.forEach(cloud)
// == fireflies
add(still())
for (let i = 0; i < 18; i++) {
  const fly = glow(1.5, 1.5, 3.4, '#cfe86a', .45) + sprite(FLIES[i % 3], FLY_PAL)
  const x = hash(i, 1) * cols - 1, y = rows * (.08 + .65 * hash(i, 3)) - 1
  add(at(x, y, swing(6, 0, .2 * (1 + hash(i, 2)), i, swing(0, 3.5, .17 * (1 + hash(i, 4)), i * 2, pulse(.1, Math.PI / (.6 + .5 * hash(i, 5)), i * 1.7, fly)))))
}
// == jellyfish
add(still(c => c.ch !== 'o'))
add(sheet(.01, 11, { ch: '.', fg: '#9cc8ff', a: .35 }, 0, -.6))
add(frames([0, 1, 2].map(k => {
  const ring = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const c = scene.cell(x, y, cols, rows, k / 3); if (c?.ch === 'o') ring.push([x, y, c]) }
  return cells(ring)
}), 3))
JELLY.forEach(([fx, pal, v, a], i) => {
  const span = rows + 34
  add(at(fx * cols - 6.5, 0, swing(2.5, 0, .35, i, slide(0, 0, span / v, i / 4 + .12, fade(a, frames(JELLIES.map(j => sprite(j, pal, { seed: i * 997 })), 1.1, i * .5)), rows + 4, -30))))
})
// == honu-lagoon
// (the letters on the creatures' tiles are 10% darker than the tile: too faint to be worth their length)
for (const c of Object.values(REEF_PAL)) c.ch = ''
add(still())
add(sheet(.008, 11, { ch: '.', fg: '#cdeefa', a: .35 }, 0, -.5))
for (let i = 0; i < 9; i++) add(at(Math.floor(hash(i, 31) * cols), 0, swing(1, 0, 1, i,
  slide(0, 0, (rows + 4) / (1.8 * (1 + hash(i, 32))), hash(i, 33), cells([[0, 0, { ch: 'o', fg: '#e8fbff', a: .65 }]]), rows, -4))))
{
  const T = REEF_THINGS, F = REEF_FRAMES, art = (list, o) => list.map(a => sprite(a, REEF_PAL, o))
  const place = n => placeOf(T[n], cols, rows)
  const swim = (n, v, left, inner) => {
    const w = T[n].art[0].length, f = (place(n)[0] + w / 2 + w) / (cols + w * 2)
    add(at(-w / 2, place(n)[1], drifting(left ? 1 - f : f, v, w, inner, left)))
  }
  ;['weedL', 'weedM', 'weedR'].forEach((n, i) => {
    const [x, y] = place(n), sway = [0, 1, 2, 3, 4, 5].map(k => {
      const s = swaying(T[n].art, k / 6 * 2 * Math.PI / 1.2, i), list = []
      for (let gy = 0; gy < s.h; gy++) for (let gx = 0; gx < s.w; gx++) { const c = s.field(gx, gy); if (c) list.push([gx, gy, c.c]) }
      return cells(list)
    })
    add(at(x - 2, y, frames(sway, 6 * 1.2 / (2 * Math.PI))))
  })
  add(at(...place('star'), frames(art([F.star[0], F.star[3]]), .3)))
  swim('turtle', .8, false, swing(0, .8, .6, 0, frames(art(F.turtle, { shadow: '#0b3d7a' }), 2.2)))
  swim('yellow', 1.3, true, F.yellow.map((p, i) => at(p.dx, p.dy, swing(.8, .7, 1, i * 2, frames(art(p.frames), 4, i * 1.3)))).join(''))
  swim('tang', 2, true, swing(0, .5, 1.4, 0, frames(art(F.tang[0]), 5)))
  // a fish that swims to and fro turns round at each end: the turn has the swing's own period
  const hover = (n, i, w, reach, rate, right) => {
    const [x, y] = place(n), [a, b] = right ? [0, 1] : [1, 0]
    add(at(x, y, swing(0, .7, 1.1, i, swing(reach, 0, w, 0, frames([frames(art(F[n][a]), rate), frames(art(F[n][b]), rate)], w / Math.PI)))))
  }
  hover('clownA', 0, .7, 2.5, 5, true); hover('clownB', 2, .6, 2.5, 5, true)
  hover('idolA', 0, .45, 1.5, 3, false); hover('idolB', 2, .4, 1.5, 3, false)
  add(at(...place('crab'), swing(4, 0, .9, 0, frames(art(F.crab), 6))))
}
// == koi-pond
{
  const ring = (x, y, k) => {
    for (let i = 0; i < 5; i++) {
      const rr = (k * 1.25 + i * 3.7) % 10, d = Math.hypot(x - (SIDE + hash(i, 61) * (cols - SIDE)), y - hash(i, 62) * rows)
      if ((Math.abs(d - rr) < .5 || Math.abs(d - rr + 2.2) < .5) && hash(x, y, 63) < .7) return { ch: 'o', fg: '#d6f1e8', a: .4 * (1 - rr / 10) }
    }
  }
  add(frames([0, 1, 2, 3, 4, 5, 6, 7].map(k => {
    const list = []
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const c = ring(x, y, k); if (c) list.push([x, y, c]) }
    return cells(list)
  }), 1.28))
  const lily = c => Object.values(LILY_PAL).includes(c)
  add(still(c => !lily(c) && c.ch !== 'o'))
  // the fish are drawn straight, heading right, then steered round their loops
  carpPath = (_c, _r, _i, s) => [60 + s * 100, 20]
  for (const i of [0, 1, 2]) {
    const w = .06 + i * .01, [mx, my, rx, ry, , dir] = CARP_LOOPS[i]
    const swims = [0, 1, 2, 3].map(k => {
      const s = carp(cols, rows, 0, i), t = k / 4 * 2 * Math.PI / 3.2
      const f = carp(cols, rows, t, i), list = []
      for (let gy = 0; gy < f.h; gy++) for (let gx = 0; gx < f.w; gx++) { const c = f.field(gx, gy); if (c) list.push([gx - f.w / 2, gy - f.h / 2, c.c]) }
      return cells(list.map(([x, y]) => [x + .8, y + .8, { bg: '#0b3430', fg: '#0b3430', ch: '', a: .4 }])) + cells(list, i * 40)
    })
    let last
    const N = 32, pts = Array.from({ length: N + 1 }, (_, k) => {
      const a = dir * k / N * 2 * Math.PI + i * 2, W = cols - SIDE
      let deg = Math.atan2(rows * ry * Math.cos(a) * dir, -W * rx * Math.sin(a) * dir) * 180 / Math.PI
      if (last !== undefined) while (Math.abs(deg - last) > 180) deg += deg < last ? 360 : -360 // (never the long way round)
      last = deg
      return [SIDE + W * (mx + rx * Math.cos(a)), rows * (my + ry * Math.sin(a)), deg]
    })
    add(orbit(pts, 2 * Math.PI / w, frames(swims, 4 * 3.2 / (2 * Math.PI))))
  }
  add(still(lily))
  for (let i = 0; i < 7; i++) add(at(0, hash(i, 78) * rows, slide(-2, cols + 2, cols / .3, hash(i, 79), cells([[0, 0, { bg: '#f4b6cc', fg: '#8a2d55', a: .85 }]]))))
}
// == lantern-night
add(still(c => c.ch !== '|'))
{
  const bank = Math.round(rows * BANK)
  add(frames([0, .5].map(t => {
    const list = []
    for (let y = bank; y < bank + 4; y++) for (let x = 0; x < cols; x++) { const c = scene.cell(x, y, cols, rows, t); if (c?.ch === '|') list.push([x, y, c]) }
    return cells(list)
  }), 2))
  for (const k of [0, 1, 2]) {
    const W = cols + 4, list = [], id = `r${k}`
    for (let y = bank + 1; y < rows; y++) if (y % 3 === k) for (let x = 0; x < W; x++)
      if (hash(Math.floor(x / 4), y, 45) < .07) list.push([x, y, { ch: (x + y) % 2 ? '~' : '-', fg: '#8fb0d6', a: .2 }])
    defs.push(`<g id="${id}">${cells(list)}</g>`)
    add(slide(0, -W, W / (1 + k * .3), 0, `<use href="#${id}"/><use href="#${id}" x="${W}"/>`))
  }
  ;['far', 'near'].forEach((n, i) => defs.push(`<g id="${n}">${glow(i ? 4 : 2.5, i ? 8 : 4, i ? 7 : 4, '#ffb347', i ? .42 : .28)}${
    frames([0, 4, 2].map(k => sprite(LANTERN_ARTS[i][k], LANTERN_PAL)), 2.2)}</g>`))
  LANTERNS.forEach(([fx, depth, v], i) => {
    const near = depth > .5
    add(at(0, rows * BANK + 1 + depth * (rows * (1 - BANK) - 16), drifting(fx, v, near ? 8 : 5,
      swing(0, .5, .8, i * 2, fade(.7 + .3 * depth, `<use href="#${near ? 'near' : 'far'}"/>`)))))
  })
}
// == neon-rain
{
  const ground = rows - STREET, { near } = cityOf(cols, rows)
  // rain falls behind the houses, as before, in strokes two cells long
  const P = 51, list = []
  for (let q = 0; q < P; q += 3) for (let track = 0; track < cols + 18; track++) if (hash(track, q / 3, 27) < .09)
    for (const m of [0, 1]) list.push([track - (q + m) * RAIN_K, q + m, { ch: '/', fg: '#a9c4f0', a: m ? .6 : .28 }])
  defs.push(`<g id="rain">${cells(list)}</g>`)
  add(slide(0, -P * RAIN_K, P / RAIN_V, 0, `<use href="#rain"/><use href="#rain" x="${n2(P * RAIN_K)}" y="${-P}"/>`, 0, P))
  // one soft flash, and rarely: the app stills a scene that flickers
  add(at(SIDE + 6, rows * .03, dash(0, 0, .7, 46, 20, glow(4, 6, 16, '#a9bcff', .35) + sprite(boltArt(3), BOLT_PAL))))
  add(at(cols * .84, rows * .03, dash(0, 0, .7, 46, 43, glow(4, 6, 16, '#a9bcff', .35) + sprite(boltArt(5), BOLT_PAL))))

  const house = (x, y) => scene.cell(x, y, cols, rows, 0)
  const windows = [...CITY.win, CITY.farWin], fixed = [], lamps = [[], [], []]
  for (let y = 0; y < ground; y++) for (let x = 0; x < cols; x++) {
    const c = house(x, y)
    if (!c?.bg) continue
    const wall = c.bg === CITY.farWin.bg ? CITY.far : windows.includes(c) || c === CITY.dark ? CITY.wall : c
    if (windows.includes(c) && hash(x, y, 24) < .1) { fixed.push([x, y, wall]); lamps[Math.floor(hash(x, y, 26) * 3)].push([x, y, c]) }
    else fixed.push([x, y, c])
  }
  add(cells(fixed))
  key('lamp', '0%{opacity:1}60%,to{opacity:0}')
  lamps.forEach((l, i) => add(g(cells(l), `lamp ${11 + i * 5}s step-end ${-i * 4}s infinite`)))
  const beacons = [], seen = new Set()
  for (let x = 0; x < cols; x++) {
    const [h, x0, x1, b] = near[x] ?? [0]
    if (x === Math.floor((x0 + x1) / 2) && hash(b, 31) < .35 && !seen.has(b)) { seen.add(b); beacons.push([x, ground - h - 1, { ch: '*', fg: '#ff4d5e', a: .95 }]) }
  }
  beacons.forEach((b, i) => add(pulse(.2, 1.3, i * .7, cells([b]))))
  add(frames([0, 1, 2].map(k => {
    const list = []
    for (let y = 0; y < STREET; y++) for (let x = 0; x < cols; x++) { const c = street(x, y, k * .7); if (c) list.push([x, y + ground, c]) }
    return cells(list)
  }), 1.5))
  key('buzz', '0%,93%,97%{opacity:1}95%{opacity:.45}to{opacity:1}')
  signs(cols, rows, 1).forEach((s, i) => add(at(s.x, s.y, g(glow(1.5, 3.5, 6, s.glow.color, .35) + sprite(SIGNS[i].arts[0], s.pal), `buzz ${9 + i * 2}s linear ${-i * 4}s infinite`))))
  WALKERS.forEach(([f, v, left, pal], i) => add(at(-3.5, ground - 8, drifting(f - .3 - i * .35, v, 7, frames(WALK.map(a => sprite(a, pal)), 3, i), left))))
}
// == sakura-dusk
add(sheet(.006, 11, { ch: '.', fg: '#ffd6e4', a: .25 }, 0, .6))
add(still())
for (const right of [false, true]) {
  const arts = right ? BRANCHES_R : BRANCHES
  add(at(right ? cols - arts[0][0].length : 0, 0, swing(0, .4, .5, right ? 2 : 0, glow(14, 4, 8, '#f7a8c4', .16) + frames(arts.map(a => sprite(a, BRANCH_PAL)), 1.4))))
}
for (let i = 0; i < 19; i++) {
  const v = .8 + 1.2 * hash(i, 1), span = rows + 4, side = hash(i, 3) < .5
  const x = side ? cols * (.02 + .3 * hash(i, 5)) : cols * (.68 + .3 * hash(i, 5))
  add(at(x, 0, slide(0, span * .35, span / v, hash(i, 2), swing(3, 0, .9, i, fade(.35 + .6 * hash(i, 4),
    frames(PETALS.map(a => sprite(a, PETAL_PAL)), 2 + 2 * hash(i, 6), i))), -2, span - 2)))
}
// == snow-cabin
{
  const { x: cx, y: cy } = cabinAt(cols, rows)
  add(still(c => !c.bg))
  for (const [v, odds, seed, c] of [[3.2, .012, 31, { ch: '*', fg: '#ffffff', a: .7 }], [1.6, .02, 33, { ch: '.', fg: '#dfe8f6', a: .5 }]])
    add(swing(1.2, 0, .5, seed, sheet(odds, seed, c, 0, v, { wide: 2 })))
  add(still(c => c.bg))
  add(frames([0, 1, 2, 3, 4, 5].map(k => {
    const list = []
    for (let dy = 1; dy < 12; dy++) for (let x = 0; x < cols; x++) {
      const y = cy + 1 - dy, mid = cx + 12.5 + Math.sin(k / 6 * 6.28 - dy * .5) * 1.2 + dy * .45
      if (Math.abs(x - mid) <= 1 + dy * .12 && hash(x, y + k, 17) < .55) list.push([x, y, { ch: dy < 4 ? 'o' : '~', fg: '#c9d3e6', a: .45 * (1 - dy / 12) }])
    }
    return cells(list)
  }), 1.6))
  add(at(cx, cy, pulse(.8, 1.1, 0, glow(5, 7, 8, '#ffb85c', .4)) + sprite(CABIN_LIT, CABIN_PAL, { shadow: '#0a1020' })
    + frames([sprite(CABIN_ARTS[1], { Z: CABIN_PAL.Z }), ''], 1.6)))
  TREES.forEach(([fx, s], i) => {
    const x = Math.round(cols * fx)
    add(at(x, groundAt(x + 4, rows) - 11 + Math.round((1 - s) * 3), fade(.6 + .4 * s, frames(PINES.map(a => sprite(a, PINE_PAL, { halo: '#dfe8f6' })), .8, i * 1.3))))
  })
}
// == star-voyage
{
  const { cx, cy, R } = planetOf(cols, rows)
  add(sheet(.004, 17, { ch: '.', fg: '#9aa6d8', a: .35 }, -.8, 0))
  add(glow(cx, cy, R * 2.2, '#9b5fd6', .22))
  // (the rocket's trail is drawn with the rocket)
  add(still((c, x, y) => c.bg || !(y < rows * .2 && 'o'.includes(c.ch ?? ' '))))
  for (const [x, y, left, delay] of [[20, 18, 0, 12], [66, 22, 1, 3]])
    add(at(x, y, dash(left ? -24 : 24, 12, 1.3, 18, delay, glow(4, 2, 5, '#ffd1ea', .3) + sprite(STREAKS[left], STREAK_PALS[left]))))
  const N = 24, pts = Array.from({ length: N + 1 }, (_, k) => {
    const m = k / N * 2 * Math.PI
    return [cx + Math.cos(m) * R * 2.8 - 2, cy + Math.sin(m) * R * .9 - 1.5, undefined, Math.sin(m) < -.01 && Math.abs(Math.cos(m) * R * 2.8) < R + 2 ? 0 : 1]
  })
  add(orbit(pts, 2 * Math.PI / .35, sprite(MOON, MOON_PAL, { shadow: '#05040d', halo: '#c9cde0' })))
  const trail = [0, 1, 2].map(k => {
    const list = []
    for (let d = 1; d < 16; d++) for (const y of [1, 2, 3]) if (hash(d, y, k + 5) < (y === 2 ? .6 : .2) - d * .02)
      list.push([-d, y, { ch: d < 5 ? 'o' : '.', fg: d < 5 ? '#ffb347' : '#ffd1ea', a: .6 * (1 - d / 16) }])
    return cells(list)
  })
  add(at(-ROCKET_W / 2, rows * .12, drifting(.3, SPEED, ROCKET_W, swing(0, 1.5, .9, 0,
    frames(trail, 5) + glow(1, 2.5, 5, '#ffb347', .35) + frames(ROCKET.map(a => sprite(a, ROCKET_PAL)), 8)))))
}
