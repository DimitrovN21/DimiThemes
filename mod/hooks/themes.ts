import type { ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { THUMBS } from './thumbs'

export type Theme = {
  id: string
  name: string
  tagline: string
  bg: string
  text: `#${string}`
  accent: string
  /** The message box of a light theme */
  box?: `#${string}`
  /** The original's frosted panels, for a wallpaper: colour and how solid */
  glass?: [string, number]
  font?: 'mono' | 'serif'
  radius?: number
}

const theme = (id: string, name: string, tagline: string, bg: string, text: Theme['text'], accent: string, more: Partial<Theme> = {}): Theme =>
  ({ id, name, tagline, bg, text, accent, ...more })

export const THEMES: Theme[] = [
  theme('moonlit', 'Moonlit', 'A crescent moon, drifting clouds, twinkling stars', '#0d1530', '#dbe2f5', '#d9c98f', { glass: ['#162046', 0.6] }),
  theme('clawd', 'Clawd', 'A turning orange spark, drifting embers, Clawd on patrol', '#1f1714', '#f2e6df', '#d97757', { glass: ['#2e1e18', 0.65] }),
  theme('cloud-drift', 'Cloud Drift', 'White clouds over a bright sky, birds gliding by', '#d8ecfa', '#1d3447', '#2f78bd', { glass: ['#ffffff', 0.6], box: '#eff7fd' }),
  theme('honu-lagoon', 'Honu Lagoon', 'A sea turtle swimming across a lagoon', '#0f3a44', '#e3f6f2', '#5fd0b8', { glass: ['#0f3a44', 0.6] }),
  theme('koi-pond', 'Koi Pond', 'Koi circling a pond between lily pads', '#11332d', '#e4f2ea', '#ef8a4a', { glass: ['#11332d', 0.6] }),
  theme('jellyfish', 'Jellyfish', 'Jellyfish rising through deep water', '#0a1830', '#dfe7fb', '#a58cf0', { glass: ['#0c1c3a', 0.6] }),
  theme('lantern-night', 'Lantern Night', 'Paper lanterns drifting down a river', '#0b1424', '#efe6d2', '#f2a541', { glass: ['#0b1424', 0.6] }),
  theme('fireflies', 'Fireflies', 'Fireflies blinking over tall grass', '#0b130e', '#e3eedc', '#d8e86a', { glass: ['#0e1a12', 0.65] }),
  theme('neon-rain', 'Neon Rain', 'Rain over a city at night, neon signs, umbrellas', '#0c1020', '#e3e8f6', '#ff5fa2', { glass: ['#0c1020', 0.6] }),
  theme('sakura-dusk', 'Sakura Dusk', 'Cherry branches and petals in a violet evening', '#231a2e', '#f6e9f0', '#f29bb8', { glass: ['#231a2e', 0.6], radius: 10 }),
  theme('snow-cabin', 'Snow Cabin', 'A log cabin under snowy peaks, smoke and falling snow', '#0e1628', '#e6edf8', '#ffb85c', { glass: ['#0e1628', 0.6] }),
  theme('star-voyage', 'Star Voyage', 'A little rocket passing a ringed planet', '#0d0a1f', '#e6ecff', '#ff6fb5', { glass: ['#100c28', 0.6] }),
  theme('sunset-cloud', 'Sunset Cloud', 'A violet dusk, slow clouds, a coral glow', '#2b2030', '#f7e8e2', '#ff8a6b', { radius: 10 }),
  theme('sakura', 'Sakura', 'Falling petals and round corners', '#fff4f6', '#4b2a35', '#e0567f', { box: '#fff9fa', radius: 14 }),
  theme('terminal', 'Terminal', 'A green phosphor tube: scanlines, square corners', '#0a110c', '#b9f6c6', '#39e87a', { font: 'mono', radius: 0 }),
  theme('night-sea', 'Night Sea', 'Stars over a slow wave', '#0f1a2c', '#dce6fa', '#5aaeff'),
  theme('old-paper', 'Old Paper', 'Ivory grain, browned edges, a book face', '#f2e9d6', '#3a2f22', '#a5522c', { box: '#fbf5e8', font: 'serif', radius: 3 }),
]

const mix = (a: string, b: string, k: number): `#${string}` =>
  `#${[1, 3, 5].map(i => {
    const x = parseInt(a.slice(i, i + 2), 16)
    return Math.round(x + (parseInt(b.slice(i, i + 2), 16) - x) * k).toString(16).padStart(2, '0')
  }).join('')}`

const luminance = (c: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const x = luminance(a), y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
// The original's rule: text fades toward the page by up to k, but stays at 4.5:1 or better on it
const readable = (t: Theme, k: number) => {
  for (let f = k; f > 0; f -= 0.05) if (contrast(mix(t.text, t.bg, f), t.bg) >= 4.5) return mix(t.text, t.bg, f)
  return t.text
}

/** The whole look of a theme, as `$.theme.set` takes it, and what `makeColors` says of its contrast. */
export const lookOf = (t: Theme): { look: ThemeSetArgs; problems: string[] } => {
  const mode = t.box ? 'light' : 'dark'
  // The original stepped each surface toward the text. The app wants a light look's to get lighter instead, so those
  // take the colour the original gave its message box.
  const surface = (k: number) => t.box ?? mix(t.bg, t.text, k)
  const { theme: colors, problems } = makeColors({
    label: t.name,
    only: mode,
    // (danger, success and the rest are left out: the original kept the app's own)
    roles: { accent: t.accent },
    [mode]: {
      gray: {
        anchors: {
          'surface-0': t.bg,
          'surface-1': t.box ? t.bg : surface(0.03),
          'surface-2': surface(0.06),
          'surface-3': surface(0.09),
          'text-primary': t.text,
          'text-secondary': readable(t, 0.35),
          'text-muted': readable(t, 0.55),
        },
      },
    },
  })
  const style: ThemeStyle = {
    UserMessage: { backgroundColor: mix(t.bg, t.text, 0.1), color: t.text, radius: t.radius ?? 8 },
    ...(t.font ? { Text: { fontFamily: [t.font] }, Heading: { fontFamily: [t.font] } } : {}),
  }
  const glass = t.glass ? { blur: 10, tint: t.glass[0], opacity: t.glass[1] } : { blur: 12, tint: t.bg, opacity: 0.85 }
  return { look: { colors, overrideColorScheme: mode, backdrop: { scene: t.id, glass }, style }, problems }
}

/** A theme's tile in the strip: its old screenshot, or a small drawing of its colours. */
export const tile = (t: Theme, isOn: boolean) => {
  const shot = THUMBS[t.id]
  const muted = mix(t.text, t.bg, 0.55)
  const bubble = mix(t.bg, t.text, 0.1)
  const r = Math.min(t.radius ?? 8, 11)
  const picture = shot
    ? `<image width="240" height="140" preserveAspectRatio="xMidYMid slice" href="${shot}"/>`
    : `<rect width="240" height="140" fill="${t.bg}"/><rect width="56" height="140" fill="${mix(t.bg, t.text, 0.05)}"/>
<rect x="9" y="14" width="38" height="6" rx="3" fill="${t.accent}"/><path d="M9 30h32M9 41h36M9 52h26M66 64h150M66 75h120" stroke="${muted}" stroke-width="5"/>
<rect x="148" y="12" width="82" height="22" rx="${r}" fill="${bubble}"/><rect x="66" y="100" width="164" height="28" rx="${r}" fill="${bubble}"/><circle cx="215" cy="114" r="8" fill="${t.accent}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="140" viewBox="0 0 240 140"><clipPath id="w"><rect width="240" height="140" rx="12"/></clipPath><g clip-path="url(#w)">${picture}</g>${
    isOn ? `<rect x="2.5" y="2.5" width="235" height="135" rx="10" fill="none" stroke="${t.accent}" stroke-width="5"/>` : ''}</svg>`
}
