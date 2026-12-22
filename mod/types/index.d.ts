/** The wallpapers' settings, as the person left them. */
export type Settings = { motion: 'grid' | 'smooth'; speed: number; cell: number; veil: number }

/** What Claude is doing, for the scenes that react to it. */
export type Mood = { status: 'idle' | 'busy' | 'waiting'; event: '' | 'tool' | 'error' | 'done'; hasReply: boolean }

/** The picker's tabs. */
export type Tab = 'live' | 'colour'

declare module 'claude-code' {
  interface PluginState {
    'dimithemes': { isOpen: boolean; current: string; tab: Tab; settings: Settings; mood: Mood }
  }
}
