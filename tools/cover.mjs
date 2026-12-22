// How much each scene's sprites cover, in windows of 1512x945 points: more than its `cover` and the app drops them.
// node tools/cover.mjs   (exits 1 if any scene is over)
import { readFileSync, readdirSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
const dir = new URL('../mod/hooks/shaders/', import.meta.url)
const src = readFileSync(new URL('render.mjs', import.meta.url), 'utf8')
const v = (...p) => { const a = p.length === 1 ? [p[0], p[0], p[0], p[0]] : p; return { x: a[0], y: a[1], z: a[2], w: a[3] } }
let bad = 0
for (const f of readdirSync(dir).filter(f => f !== 'flat.ts')) {
  let most = 0, said = 0
  for (const [W, H] of [[1100, 700], [1512, 945], [2560, 1400]]) for (const cell of [14, 18, 22]) for (const T of [3, 40, 111, 260, 700]) {
    const lib = libOf(W, H, cell, T), body = stripTypeScriptTypes(readFileSync(new URL(f, dir), 'utf8')).replace(/^import.*$/gm, '').replace('int(a * b)', 'Math.imul(a, b)').replace('export default', 'return')
    const { passes } = new Function(...Object.keys(lib), body)(...Object.values(lib)), p = passes.find(p => p.place && p.o.instances)
    let area = 0
    for (let n = 0; n < p.o.instances; n++) {
      const q = [0, 1, 2, 3].map(k => p.place(k, n)); if (q[0].hide) continue
      const X = q.map(s => Math.min(1, Math.max(-1, s.at.x))), Y = q.map(s => Math.min(1, Math.max(-1, s.at.y)))
      area += (Math.max(...X) - Math.min(...X)) * (Math.max(...Y) - Math.min(...Y)) / 4 * W * H
    }
    said = p.o.cover; most = Math.max(most, area / (1512 * 945))
  }
  if (most > said) bad = 1
  console.log(f.padEnd(20), 'cover', said, ' uses', most.toFixed(2), most > said ? ' OVER' : '')
}
process.exitCode = bad
function libOf(W, H, cell, T) {
  const lib = new Function('Math', 'v', 'W', 'H', 't0', 'comp', 'chat', src.slice(src.indexOf('const lib = '), src.indexOf('for (const id of ids)')) + 'return lib')(Math, v, W, H, T, { x: .4, y: .03, z: .8, w: .15 }, 0)
  const values = lib.values()
  return { ...lib, values: () => ({ ...values, cell }) }
}
