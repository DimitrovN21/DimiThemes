# dimithemes

17 themes for Claude Code in the Claude desktop app, 12 of them animated ASCII wallpapers.

They are the themes of [claude-desktop-themes](https://github.com/0toshigami/claude-desktop-themes) by 0toshigami (MIT),
rebuilt on Claude's own theme support. There is no browser extension, no `REACT_PROFILE` and no restart.

This is a community mod. It is not made or endorsed by Anthropic.

## Install

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with
`DimitrovN21/dimithemes`, then **Add plugin**.

At the prompt of a Claude Code terminal session (answer `y` to add the marketplace, then pick a scope):

```
/plugin install dimithemes --marketplace DimitrovN21/dimithemes
```

From a shell:

```
claude plugin install dimithemes --marketplace DimitrovN21/dimithemes
```

It needs a version of Claude with native theme support. It was made and tested on Claude Code 2.1.354.

## Use

- `/dimithemes` opens or closes the picker above the message box. It has a tab for live wallpapers and one for colour themes.
- `/dimithemes koi-pond` puts one on by name. `/dimithemes off` goes back to Claude's own look.
- Your pick is remembered, and new Claude Code sessions start with it.
- With a wallpaper on, the picker also sets its motion, speed, size and chat backdrop.

**Live wallpapers:** Moonlit, Clawd, Cloud Drift, Honu Lagoon, Koi Pond, Jellyfish, Lantern Night, Fireflies, Neon Rain,
Sakura Dusk, Snow Cabin, Star Voyage.

**Colour themes:** Sunset Cloud, Sakura, Terminal, Night Sea, Old Paper.

Under Reduce Motion, on mobile, or without a GPU, a simpler drawing of each scene shows instead.

## How it is made

The wallpapers are the original drawing code, ported to shaders (`mod/hooks/shaders`). The simpler drawings are in
`mod/hooks/scenes.ts`. `tools` makes both:

- `node tools/build.mjs` writes them from `tools/live.js` and `tools/engine.ts`.
- `node tools/cover.mjs` checks that each scene's sprites fit the limit the app draws within.
- `bash tools/compare.sh <folder> <seconds> <0 or 1>` measures them against the original engine in `tools/legacy`.
- `claude plugin test mod` runs the tests.

## License

MIT, see [LICENSE](LICENSE). The original themes and artwork are copyright 0toshigami.
