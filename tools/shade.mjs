// Fills engine.ts for one scene of live.js
import { readFileSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const text = f => readFileSync(new URL(f, here), 'utf8')
const engine = text('engine.ts'), kit = text('legacy/kit.js'), font = JSON.parse(text('glyphs.json'))
const all = text('live.js').split(/^\/\/ == ([\w-]+)$/m)
const num = c => (c === undefined ? -1 : parseInt(c.slice(1), 16))
const FLAT = `const kindAt = (off, w, h, x, y, frame, more, t) => artAt(off + frame * -floor(-(w * h) / @per), w, h, x, y)`
export const shaderOf = (id, [bg, sky, band], accent) => {
  const at = all.indexOf(id)
  if (at < 0) return undefined
  const [setup, scene, stamps] = all[at + 1].split(/^\/\/ --$/m)
  const arts = [], pal = [[-1, 0, 0, 0]], names = {}, o = { count: 1, cover: 1, most: 22, passes: '', kind: FLAT }
  const marked = {}
  const letters = [...'St%;:X', ...".:',o"]
  const letter = ch => { let i = letters.indexOf(ch); if (i < 0) i = letters.push(ch) - 1; return i + 1 }
  const art = (name, frames, colors, { halo, shadow, glow, size } = {}) => {
    names[name] = arts.length
    const inset = halo ? 1 : 0
    if (halo) { // the loose letters round the art, as one more kind of cell
      frames = frames.map(f => { const w = f[0].length, g = [' '.repeat(w + 2), ...f.map(r => ` ${r} `), ' '.repeat(w + 2)].map(r => [...r]); for (const [x, y] of haloOf(f)) g[y + 1][x + 1] = '\u0001'; return g.map(r => r.join('')) })
      colors = halos.get(colors) ?? halos.set(colors, { ...colors, '\u0001': { fg: halo, a: .3 } }).get(colors)
    }
    arts.push({ frames, colors, inset, shadow, glow, size })
  }
  let haloOf; const halos = new Map()
  new Function('art', 'opt', 'mark', 'give', `${kit}\ngive(haloOf);\nSIDE = 14;\n${text(`legacy/${id}.js`)}\n${setup}`)(art, v => Object.assign(o, v), (k, v) => { marked[k] = v }, f => { haloOf = f })
  // each art's own colours, numbered from 1; arts that share a palette share its rows
  const bases = new Map()
  for (const a of arts) {
    if (!bases.has(a.colors)) {
      const keys = Object.keys(a.colors)
      bases.set(a.colors, { base: pal.length - 1, keys })
      for (const k of keys) { const c = a.colors[k]; pal.push([num(c.bg), num(c.fg), c.a, c.ch === undefined ? (c.bg ? -1 : -2) : c.ch === '' ? 0 : letter(c.ch)]) }
    }
    Object.assign(a, bases.get(a.colors))
  }
  const bits = Math.max(1, ...arts.map(a => Math.ceil(Math.log2(a.keys.length + 1)))), per = Math.floor(32 / bits)
  const words = [], dir = []
  for (const a of arts) {
    dir.push([words.length, ...(a.size ?? [a.frames[0][0].length, a.frames[0].length]), a.base])
    for (const f of a.frames) {
      const cells = f.flatMap(r => [...r].map(ch => a.keys.indexOf(ch) + 1))
      for (let i = 0; i < cells.length; i += per) words.push(cells.slice(i, i + per).reduce((s, v, j) => s | v << j * bits, 0))
    }
  }
  const fours = list => { const out = []; for (let i = 0; i < list.length; i += 4) out.push(`[${[0, 1, 2, 3].map(j => list[i + j] ?? 0).join(', ')}]`); return out.join(', ') }
  const rowsOf = rows => rows.map(r => `[${r.join(', ')}]`).join(', ')
  const [kind, stops] = sky.split('|'), [type, ...n] = kind.split(' '), [rx, ry, cx, cy] = n.map(v => v / 100)
  const S = stops.split(',').map(s => { const [c, p] = s.split(' '); return [num(c), p / 100] })
  const lane = f => { let e = `${f}(${S[0][0]}) / 255`; for (let i = 1; i < S.length; i++) e = `(q < ${S[i - 1][1]} ? ${e} : ${f}(${S[i - 1][0]}) / 255 + (${f}(${S[i][0]}) - ${f}(${S[i - 1][0]})) / 255 * clamp((q - ${S[i - 1][1]}) / ${+(S[i][1] - S[i - 1][1]).toFixed(4)}, 0, 1))`; return e }
  const skyCode = `skyAt(${type === 'linear' ? 'v' : type === 'tilt' ? '((X - size.x / 2) * 0.08716 + (Y - size.y / 2) * 0.99619) / (size.x * 0.08716 + size.y * 0.99619) + 0.5' : `hypot((u - ${cx}) / ${rx}, (v - ${cy}) / ${ry})`})`
  const skyFn = `const skyAt = q => ({ x: ${lane('redOf')}, y: ${lane('greenOf')}, z: ${lane('blueOf')} })\n`
  const B = [[.16, 0], [.25, 1], [.35, 0], [.66, 0], [.77, .7], [.88, 0]]
  const bandCode = band ? B.slice(1).map(([p, k], i) => { const [p0, k0] = B[i]; return k || k0 ? `(u >= ${p0} && u < ${p} ? ${+(band * k0).toFixed(4)} + ${+(band * (k - k0) / (p - p0)).toFixed(4)} * (u - ${p0}) : 0)` : '' }).filter(Boolean).join(' + ') : '0'
  const fill = s => s.replace(/G'(\\?.)'/g, (_, c) => letter(c.at(-1))).replace(/'(#[0-9a-f]{6})'/g, (_, c) => num(c))
    .replace(/@(\w+)/g, (m, k) => (k in names ? names[k] : k in marked ? marked[k] : m))
  const body = [scene, stamps, engine.split('@scene')[0], o.kind].map(fill) // (first, so every letter has its number)
  const marks = { most: o.most, sky: skyCode, band: bandCode, bits, per, mask: 2 ** bits - 1, count: o.count, cover: o.cover, bg: num(bg), accent: num(accent), passes: o.passes,
    dir: rowsOf(dir), looks: rowsOf(arts.map(a => [a.inset, num(a.shadow), num(a.glow?.[0]), a.glow?.[1] ?? 0])),
    art: fours(words.length ? words : [0]), seed: o.seed ?? 'x + k, y', reachS: o.grow ? '(L.w + s.more)' : 'L.w', reachP: o.grow ? '(L.w + more)' : 'L.w',
    palette: o.tint ? `const PAL = table([${pal.map(r => r[0]).join(', ')}])\nconst palAt = i => ({ x: PAL.at(i), y: shade(PAL.at(i), ${o.tint}), z: ${pal[1][2]}, w: -1 })` : `const PAL = table([${rowsOf(pal)}])\nconst palAt = i => PAL.at(i)`, letters: fours(letters.flatMap(ch => font[ch])),
    scene: skyFn + body[0], stamps: `${body[3]}\n${body[1]}` }
  let out = fill(engine)
  for (let i = 0; i < 3; i++) out = out.replace(/@([a-z]\w*)/g, (m, k) => (k in marks ? marks[k] : m))
  if (/@\w/.test(out)) throw new Error(`${id}: ${out.match(/@\w+/)[0]} is not filled`)
  return `// Generated by tools/build.mjs from tools/engine.ts and tools/live.js.\n// @ts-nocheck\n${out.replace(/^\/\/ (The old canvas|Scalars).*\n/gm, '')}`
}
