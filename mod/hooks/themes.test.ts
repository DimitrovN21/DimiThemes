import { expect, test } from 'claude-code/testing'

import { checkColors } from './make-colors.js'
import { SCENES } from './scenes'
import { THEMES, lookOf } from './themes'

test('every theme has a scene and colours Desktop will paint', async () => {
  for (const t of THEMES) {
    const { look, problems } = lookOf(t)
    expect(typeof SCENES[t.id]).toBe('string')
    expect([t.id, ...problems.filter(p => p.startsWith("Desktop won't paint")), ...checkColors(look.colors).filter(p => p.startsWith("Desktop won't paint"))]).toEqual([t.id])
  }
})

const FROM = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

test('/dimithemes puts one on, keeps it, draws its scene, and takes it off', async ($, on) => {
  const calls: string[] = []
  const store = new Map<string, unknown>()
  on('theme.set', (_, e) => {
    calls.push(e.backdrop && 'scene' in e.backdrop ? String(e.backdrop.scene) : '?')
    return { value: { isDrawn: true, requestId: 'r' } }
  })
  on('theme.clear', () => {
    calls.push('clear')
    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  on('store.get', (_, e) => ({ value: store.get(e.key) }))
  on('store.set', (_, e) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })
  on('command.register', () => ({ value: { command: 'dimithemes' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  const start = () => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  await start()
  expect(calls).toEqual([])
  await $.command.run({ command: 'dimithemes', args: 'Koi Pond', ...FROM })
  await start()
  expect(calls).toEqual(['koi-pond', 'koi-pond'])
  await $.command.run({ command: 'dimithemes', args: 'off', ...FROM })
  await start()
  expect(calls).toEqual(['koi-pond', 'koi-pond', 'clear'])

  for (const t of THEMES) {
    const ui = await $.ui.mount({
      plugin: 'dimithemes', component: 'Backdrop', requestId: 'b', surface: 'desktop',
      props: { scene: t.id, plugin: 'dimithemes', glass: false },
    })
    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})

test('a wallpaper follows the settings and what Claude is doing', async ($, on) => {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('store.get', (_, e) => ({ value: e.key === 'settings' ? { motion: 'smooth', speed: 2, cell: 99, veil: 0 } : 'koi-pond' }))
  on('command.register', () => ({ value: { command: 'dimithemes' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.state', (_, e) => e)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({
    plugin: 'dimithemes', component: 'Backdrop', requestId: 'b', surface: 'desktop',
    props: { scene: 'koi-pond', plugin: 'dimithemes', glass: false },
  })
  const values = async () => (await ui.find({ type: 'Shader' }))?.props.values as Record<string, number>
  // (99 is no size the picker offers, so the default stands)
  expect(await values()).toEqual({ thinking: 0, waiting: 0, error: 0, chat: 0, grid: 0, speed: 2, cell: 14, veil: 0 })
  await $.session.state({ status: 'busy' })
  expect([(await values()).thinking, (await values()).chat]).toEqual([1, 1])
  await $.session.state({ status: 'idle' })
  expect([(await values()).thinking, (await values()).chat]).toEqual([0, 1])
  await ui.unmount()
})

test('the picker opens on the tab of the theme that is on, and each tab lists its own', async ($, on) => {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('store.get', (_, e) => ({ value: e.key === 'theme' ? 'sakura' : undefined }))
  on('command.register', () => ({ value: { command: 'dimithemes' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'dimithemes', args: '', ...FROM })
  const ui = await $.ui.mount({ plugin: 'dimithemes', component: 'AbovePrompt', requestId: 'p', surface: 'desktop',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 40, bodyColumns: 100, scroll: { offset: 0, isAtEnd: true }, view: 'main' } as never,
  })
  const listed = async () => {
    const found = await Promise.all(THEMES.map(t => ui.find({ key: `use-${t.id}` })))
    return THEMES.filter((_, i) => found[i]).map(t => t.id)
  }
  const colour = ['sunset-cloud', 'sakura', 'terminal', 'night-sea', 'old-paper']
  expect((await listed()).sort()).toEqual([...colour].sort())
  await ui.press({ key: 'tab-live' })
  expect((await listed()).length).toBe(12)
  expect((await listed()).some(id => colour.includes(id))).toBe(false)
  await ui.unmount()
})
