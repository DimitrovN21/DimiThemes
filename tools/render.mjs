// Runs a shader file on the CPU and compares it with the old engine. node tools/render.mjs <outdir> <time> <chat 0|1> [id...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
const here = new URL('.', import.meta.url), text = f => readFileSync(new URL(f, here), 'utf8')
const [dir, T, chat, ...ids] = process.argv.slice(2), W = 1400, H = 860, t0 = +T
mkdirSync(dir, { recursive: true })
const comp = { x: .4, y: .03, z: .8, w: .15 }
const v = (...p) => { const a = p.length === 1 ? [p[0], p[0], p[0], p[0]] : p; return { x: a[0], y: a[1], z: a[2], w: a[3] } }
const lib = { abs: Math.abs, atan: Math.atan2, time: 0, exp: Math.exp, cos: Math.cos, sin: Math.sin, sqrt: Math.sqrt, floor: Math.floor, pow: Math.pow, max: Math.max, min: Math.min, PI: Math.PI,
  fract: x => x - Math.floor(x), clamp: (x, a, b) => Math.min(b, Math.max(a, x)), mod: (a, b) => a - b * Math.floor(a / b), int: x => x | 0, signed: x => x, unsigned: x => x >>> 0,
  dt: 0, composer: comp, size: { x: W, y: H }, vec2: v, vec4: v,
  values: () => ({ thinking: 0, chat: +chat, error: 0, grid: 1, speed: 1, cell: 14, veil: .4, waiting: 0 }),
  table: list => { const rows = list.map(r => (Array.isArray(r) ? { ...r, ...v(...r, 0, 0, 0) } : r)), n = rows.length - 1; return { at: i => rows[Math.min(n, Math.max(0, Math.floor(i)))] } },
  buffer: (o, f) => { const m = [], one = v(t0, 0, 0, 1), [w, h] = o.size; return { at: c => {
    const x = Math.min(w - 1, Math.max(0, Math.floor(c.x))), y = Math.min(h - 1, Math.max(0, Math.floor(c.y))), k = y * w + x
    if (w === 1) return one
    return m[k] ??= f({ cell: { x, y } }) } } },
  picture: f => ({ picture: f }), shapes: (o, place, paint) => ({ o, place, paint }), shader: o => o }
for (const id of ids) {
  const src = stripTypeScriptTypes(text(`../mod/hooks/shaders/${id}.ts`)).replace(/^import.*$/gm, '').replace('int(a * b)', 'Math.imul(a, b)').replace('export default', 'return')
  const out = new Float32Array(W * H * 3), { passes } = new Function(...Object.keys(lib), src)(...Object.values(lib))
  for (const p of passes) {
    if (p.picture) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = p.picture({ point: { x: x + .5, y: H - y - .5 }, px: 1 }), i = (y * W + x) * 3; out[i] = c.x; out[i + 1] = c.y; out[i + 2] = c.z }
    if (p.place) for (let n = 0; n < (p.o.instances ?? 1); n++) {
      const q = [0, 1, 2, 3].map(k => p.place(k, n)); if (q[0].hide) continue
      const X = q.map(s => (s.at.x + 1) / 2 * W), Y = q.map(s => (1 - s.at.y) / 2 * H), lim = (a, m) => Math.max(0, Math.min(m, Math.round(a)))
      for (let y = lim(Math.min(...Y), H); y < lim(Math.max(...Y), H); y++) for (let x = lim(Math.min(...X), W); x < lim(Math.max(...X), W); x++) {
        const c = p.paint({ point: { x: x + .5, y: H - y - .5 }, px: 1, a: q[0].a, b: q[0].b }), i = (y * W + x) * 3
        out[i] = c.x + out[i] * (1 - c.w); out[i + 1] = c.y + out[i + 1] * (1 - c.w); out[i + 2] = c.z + out[i + 2] * (1 - c.w)
      }
    }
  }
  writeFileSync(`${dir}/${id}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), Buffer.from(out.map(c => Math.round(Math.max(0, Math.min(1, c)) * 255)))]))
  // the original: its kit, its scene and its draw(), at the same time and size
  const { bg, sky } = JSON.parse(text('out/skies.json'))[id]
  const col = `[${comp.x * W}, ${comp.z * W}]`
  writeFileSync(`${dir}/${id}.html`, `<body style="margin:0"><div style="width:${W}px;height:${H}px;background:${sky}"></div><script>
Object.defineProperty(window,'innerWidth',{value:${W}});Object.defineProperty(window,'innerHeight',{value:${H}});
const root=document.documentElement;
${text('legacy/kit.js').replace('let CELL = 22', 'let CELL = 14')}
${text('legacy/engine.js').split('let wall;')[0].replace('let SIDE', 'var SIDE')}
SIDE=${Math.round((comp.x + comp.z - 1) * W / 14)};
${text(`legacy/${id}.js`)}
const canvas=document.createElement('canvas');canvas.width=${W};canvas.height=${H};canvas.style='position:fixed;left:0;top:0';document.body.append(canvas);
const ctx=canvas.getContext('2d');ctx.font='bold '+Math.round(CELL*13/22)+"px Consolas, 'Cascadia Code', monospace";ctx.textAlign='center';ctx.textBaseline='middle';

draw({ctx,scene:SCENES['${id}'],time:${t0},measured:Infinity,col:${+chat ? col : 'undefined'},veil:.4,bg:'${bg}',grid:true})
</script>`)
}
