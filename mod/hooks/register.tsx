import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Mood, Settings, Tab } from '../types'
import { SCENES } from './scenes'
import { THEMES, lookOf, tile } from './themes'

const ME = 'dimithemes'
const isOpen = atom({ plugin: 'dimithemes', key: 'isOpen' } as const, false)
const current = atom({ plugin: 'dimithemes', key: 'current' } as const, '')
const TABS: { id: Tab; label: string }[] = [{ id: 'live', label: 'Live wallpapers' }, { id: 'colour', label: 'Colour themes' }]
const tab = atom({ plugin: 'dimithemes', key: 'tab' } as const, 'live' as Tab)
// (only a wallpaper has glass)
const tabOf = (t: (typeof THEMES)[number]): Tab => (t.glass ? 'live' : 'colour')

// The original's own defaults
const DEFAULTS: Settings = { motion: 'grid', speed: 4, cell: 14, veil: 0.4 }
const settings = atom({ plugin: 'dimithemes', key: 'settings' } as const, DEFAULTS)
const mood = atom({ plugin: 'dimithemes', key: 'mood' } as const, { status: 'idle', event: '', hasReply: false } as Mood)
const CHOICES: { key: keyof Settings; label: string; options: { value: string; label: string }[] }[] = [
  { key: 'motion', label: 'Motion', options: [{ value: 'grid', label: 'Cell by cell' }, { value: 'smooth', label: 'Smooth' }] },
  { key: 'speed', label: 'Speed', options: [1, 2, 4, 8, 16].map(n => ({ value: String(n), label: `${n}×` })) },
  { key: 'cell', label: 'Size', options: [{ value: '14', label: 'Small' }, { value: '18', label: 'Medium' }, { value: '22', label: 'Large' }] },
  { key: 'veil', label: 'Chat backdrop', options: [0, 0.2, 0.4, 0.6, 0.8].map(n => ({ value: String(n), label: n ? `${n * 100}%` : 'Off' })) },
]
// Only a value the picker offers: what is stored may be from another version
const cleaned = (saved: unknown): Settings => {
  const from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>
  const has = (key: keyof Settings) => CHOICES.some(c => c.key === key && c.options.some(o => o.value === String(from[key])))
  return {
    motion: from.motion === 'smooth' ? 'smooth' : 'grid',
    speed: has('speed') ? Number(from.speed) : DEFAULTS.speed,
    cell: has('cell') ? Number(from.cell) : DEFAULTS.cell,
    veil: has('veil') ? Number(from.veil) : DEFAULTS.veil,
  }
}
const choose = async ($: EngineInterface, key: keyof Settings, value: string) => {
  const next = cleaned({ ...(await read($, settings)), [key]: value })
  await update($, settings, () => next)
  await $.store.set('settings', next)
}

// Something just happened: the scene shows it for 1.2 seconds, as before
let latest = 0
const signal = async ($: EngineInterface, event: Mood['event']) => {
  if (!(await read($, current))) return
  const mine = ++latest
  await update($, mood, m => ({ ...m, event }))
  $.clock.after(1200, () => {
    if (mine === latest) void update($, mood, m => ({ ...m, event: '' as const }))
  })
}

// Puts a theme on ('' is Claude's own) and answers what to tell the person when nothing draws it
const wear = async ($: EngineInterface, id: string): Promise<string | undefined> => {
  const theme = THEMES.find(t => t.id === id)
  if (!theme) {
    await $.theme.clear()
    await update($, current, () => '')
    return undefined
  }
  const set = await $.theme.set(lookOf(theme).look)
  await update($, current, () => theme.id)
  return set.isDrawn ? undefined : set.reason
}

const pick = async ($: EngineInterface, id: string) => {
  const reason = await wear($, id)
  await $.store.set('theme', id)
  if (reason) $.ui.toast(reason)
  return reason
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'dimithemes', description: 'Pick a theme, or name one: /dimithemes koi-pond, /dimithemes off' })
    const kept = cleaned(await $.store.get('settings'))
    await update($, settings, () => kept)
    const saved = await $.store.get('theme')
    // (nothing saved: leave alone a theme another mod set)
    if (typeof saved === 'string' && saved) await wear($, saved)
    return next(e)
  })

  on('command.run', { command: 'dimithemes' }, async ($, e) => {
    const word = e.args.trim().toLowerCase().replace(/\s+/g, '-')
    if (!word) {
      // it opens on the tab of the theme that is on
      const now = await read($, current), worn = THEMES.find(t => t.id === now)
      if (worn) await update($, tab, () => tabOf(worn))
      await update($, isOpen, open => !open)
      return { text: (await read($, isOpen)) ? 'Pick a theme above the message box.' : 'Closed the themes.' }
    }
    if (word === 'off' || word === 'claude') {
      await pick($, '')
      return { text: "Back to Claude's own look." }
    }
    const theme = THEMES.find(t => t.id === word)
    if (!theme) return { text: `No theme "${word}". There are: ${THEMES.map(t => t.id).join(', ')}, off.` }
    const reason = await pick($, theme.id)
    return { text: reason ? `${theme.name} is saved, but nothing draws it here: ${reason}` : `Wearing ${theme.name}.` }
  })

  on('session.state', async ($, e, next) => {
    const { status } = e
    await update($, mood, m => (m.status === status ? m : { ...m, status, hasReply: m.hasReply || status === 'busy' }))
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    void signal($, 'tool').catch(() => undefined)
    const result = await next(e)
    if (result.isError) void signal($, 'error').catch(() => undefined)
    return result
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    if (!e.agentId) void signal($, 'done').catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const source = SCENES[e.props.scene]
    if (e.props.plugin !== ME || !source || (e.surface !== 'desktop' && e.surface !== 'mobile')) return next(e)
    const { Svg, Shader } = $.ui.resolve(e)
    const still = <Svg source={source} alt={THEMES.find(t => t.id === e.props.scene)?.tagline ?? 'A wallpaper'} isInteractive />
    if (e.surface !== 'desktop') return still
    const { motion, speed, cell, veil } = cleaned(await read($, settings))
    const { status, event, hasReply }: Mood = await read($, mood)
    const thinking = status === 'busy' ? 1 : 0, waiting = status === 'waiting' ? 1 : 0, error = event === 'error' ? 1 : 0
    const values = { thinking, waiting, error, chat: hasReply ? 1 : 0, grid: motion === 'grid' ? 1 : 0, speed, cell, veil }
    const look = ['sunset-cloud', 'sakura', 'terminal', 'night-sea', 'old-paper'].indexOf(e.props.scene)
    if (look >= 0) return <Shader module="./shaders/flat.ts" values={{ look, thinking, waiting, error, tool: event === 'tool' ? 1 : 0, done: event === 'done' ? 1 : 0 }}>{still}</Shader>
    // (each module is a literal: the engine reads it off this file)
    switch (e.props.scene) {
      case 'moonlit': return <Shader module="./shaders/moonlit.ts" values={values}>{still}</Shader>
      case 'clawd': return <Shader module="./shaders/clawd.ts" values={values}>{still}</Shader>
      case 'cloud-drift': return <Shader module="./shaders/cloud-drift.ts" values={values}>{still}</Shader>
      case 'honu-lagoon': return <Shader module="./shaders/honu-lagoon.ts" values={values}>{still}</Shader>
      case 'koi-pond': return <Shader module="./shaders/koi-pond.ts" values={values}>{still}</Shader>
      case 'jellyfish': return <Shader module="./shaders/jellyfish.ts" values={values}>{still}</Shader>
      case 'lantern-night': return <Shader module="./shaders/lantern-night.ts" values={values}>{still}</Shader>
      case 'fireflies': return <Shader module="./shaders/fireflies.ts" values={values}>{still}</Shader>
      case 'neon-rain': return <Shader module="./shaders/neon-rain.ts" values={values}>{still}</Shader>
      case 'sakura-dusk': return <Shader module="./shaders/sakura-dusk.ts" values={values}>{still}</Shader>
      case 'snow-cabin': return <Shader module="./shaders/snow-cabin.ts" values={values}>{still}</Shader>
      case 'star-voyage': return <Shader module="./shaders/star-voyage.ts" values={values}>{still}</Shader>
    }
    return still
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, isOpen))) return next(e)
    const els = $.ui.resolve(e)
    const { Box, Text, Button, Select } = els
    const picked = await read($, settings)
    const Svg = 'Svg' in els ? els.Svg : undefined
    const now = await read($, current)
    const worn = THEMES.find(t => t.id === now)
    const showing = await read($, tab)

    return (
      <Box flexDirection="column" gap={1} paddingX={1}>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Text wrap="truncate-end">{worn ? `${worn.name}: ${worn.tagline}` : "Claude's own look"}</Text>
          <Box flexDirection="row" gap={1}>
            <Button key="off" label="Claude's own" dimColor={now !== ''} onPress={() => void pick($, '')} />
            <Button key="close" role="dismiss" label="Close" onPress={() => void update($, isOpen, () => false)} />
          </Box>
        </Box>
        <Box key="tabs" flexDirection="row" gap={1}>
          {TABS.map(({ id, label }) => (
            <Button key={`tab-${id}`} label={worn && tabOf(worn) === id ? `● ${label}` : label} dimColor={id !== showing}
              variant={id === showing ? 'primary' : undefined} onPress={() => void update($, tab, () => id)} />
          ))}
        </Box>
        {worn?.glass && showing === 'live' ? (
          <Box key="settings" flexDirection="row" flexWrap="wrap" gap={1} alignItems="center">
            {CHOICES.map(c => (
              <Select key={c.key} label={c.label} value={String(picked[c.key])} options={c.options} onSelect={v => void choose($, c.key, v)} />
            ))}
          </Box>
        ) : null}
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {THEMES.filter(t => tabOf(t) === showing).map(t => (
            <Box key={`tile-${t.id}`} flexDirection="column" alignItems="center">
              {Svg ? <Svg source={tile(t, t.id === now)} alt={`Preview of ${t.name}`} width={100} /> : null}
              <Button key={`use-${t.id}`} label={t.name} dimColor={t.id !== now}
                variant={t.id === now ? 'primary' : undefined} onPress={() => void pick($, t.id)} />
            </Box>
          ))}
        </Box>
      </Box>
    )
  })
}
