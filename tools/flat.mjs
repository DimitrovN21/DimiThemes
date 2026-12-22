// The still-simple version of the five colour themes, for where no shader plays (mod/hooks/shaders/flat.ts is the real one)
const svg = (style, defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><style>${style}</style><defs>${defs}</defs>${body}</svg>`
const full = 'x="-20" y="-20" width="1640" height="940"'
const petal = (x, y, rx, r, c = '#f4a6bd', o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${+(rx * .57).toFixed(2)}" transform="rotate(${r} ${x} ${y})" fill="${c}" opacity="${o}"/>`
const edge = (id, from, color, a) => `<radialGradient id="${id}" r=".7071"><stop offset="${from}" stop-color="${color}" stop-opacity="0"/><stop offset="1" stop-color="${color}" stop-opacity="${a}"/></radialGradient>`

export const flat = {
  'sunset-cloud': svg('@keyframes a{to{transform:translateX(600px)}}.a{animation:a 90s linear infinite}',
    `<radialGradient id="g" cx="0" cy="0" r="1" gradientTransform="translate(.5 1.15) scale(1.2 .55)"><stop stop-color="#ff8a6b" stop-opacity=".22"/><stop offset=".65" stop-color="#ff8a6b" stop-opacity="0"/></radialGradient>
<radialGradient id="c"><stop stop-color="#f7e8e2"/><stop offset="1" stop-color="#f7e8e2" stop-opacity="0"/></radialGradient>
<pattern id="p" width="600" height="560" patternUnits="userSpaceOnUse"><g fill="url(#c)" opacity=".1"><ellipse cx="120" cy="90" rx="90" ry="34"/><ellipse cx="420" cy="260" rx="130" ry="40"/><ellipse cx="300" cy="470" rx="70" ry="26"/></g></pattern>`,
    `<rect ${full} fill="#2b2030"/><rect ${full} fill="url(#g)"/><rect class="a" x="-620" y="-20" width="2240" height="940" fill="url(#p)"/>`),
  'sakura': svg('@keyframes a{to{transform:translateY(400px)}}.a{animation:a 22s linear infinite}',
    `<pattern id="p" width="400" height="400" patternUnits="userSpaceOnUse">${[[40, 60, 7, 30], [210, 30, 6, -20], [330, 150, 8, 60], [120, 230, 6, 10], [280, 320, 7, -45], [60, 360, 5, 75]].map(a => petal(...a)).join('')}${petal(170, 130, 5, 40, '#e0567f', .6)}${petal(370, 260, 5, -30, '#e0567f', .6)}</pattern>`,
    `<rect ${full} fill="#fff4f6"/><g opacity=".5"><rect class="a" x="-20" y="-420" width="1640" height="1340" fill="url(#p)"/></g>`),
  'terminal': svg('', `${edge('v', .62, '#000', .55)}<pattern id="p" width="9" height="3" patternUnits="userSpaceOnUse"><rect y="2" width="9" height="1" fill="#000" opacity=".22"/></pattern>`,
    `<rect ${full} fill="#0a110c"/><rect ${full} fill="url(#p)"/><rect ${full} fill="url(#v)"/>`),
  'night-sea': svg('@keyframes a{to{transform:translateX(-400px)}}@keyframes t{from{opacity:.3}to{opacity:.55}}.a{animation:a 14s linear infinite}.t{animation:t 4s ease-in-out infinite alternate}',
    `<pattern id="p" width="300" height="300" patternUnits="userSpaceOnUse">${[[30, 40, 1.5, '#dce6fa'], [120, 150, 1, '#dce6fa'], [210, 80, 1.5, '#9cc8ff'], [260, 220, 1, '#dce6fa'], [80, 260, 2, '#ffffff'], [170, 290, 1, '#9cc8ff']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}</pattern>`,
    `<rect ${full} fill="#0f1a2c"/><rect class="t" ${full} fill="url(#p)" opacity=".45"/><g transform="translate(0 854)" opacity=".35"><path class="a" d="M-400 22${'q50 -16 100 0t100 0'.repeat(13)}V80H-400Z" fill="#5aaeff"/></g>`),
  'old-paper': svg('', `<filter id="n" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .42 0 0 0 0 .28 0 0 0 .55 0"/></filter>${edge('v', .6, '#8c5f32', .28)}`,
    `<rect ${full} fill="#f2e9d6"/><rect ${full} filter="url(#n)" opacity=".35"/><rect ${full} fill="url(#v)"/>`),
}
