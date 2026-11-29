// Cartoon of Señor Sarrassoua, the author's high-school Spanish teacher, drawn around (0,0) — head about 220 wide.
const SKIN = '#D99A6C', SKIN_D = '#B97A4E', HAIR = '#2E211B', HAIR_D = '#1E1511', FRAME = '#8A6630', INK = '#3A2318'

export const shirt = `<path d="M-190 420 L-150 260 C-140 185 -95 158 -52 148 L0 205 L52 148 C95 158 140 185 150 260 L190 420 Z" fill="#FBFAF6"/>
  <path d="M-52 148 L-20 215 L0 205 Z M52 148 L20 215 L0 205 Z" fill="#E7E3DA"/>
  <path d="M-38 140 L0 205 L38 140 Z" fill="${SKIN_D}"/>`

export const head = `
  <rect x="-40" y="95" width="80" height="60" rx="20" fill="${SKIN_D}"/>
  <ellipse cx="-104" cy="12" rx="20" ry="32" fill="${SKIN}"/><ellipse cx="104" cy="12" rx="20" ry="32" fill="${SKIN}"/>
  <ellipse cx="-104" cy="14" rx="9" ry="16" fill="${SKIN_D}" opacity=".5"/><ellipse cx="104" cy="14" rx="9" ry="16" fill="${SKIN_D}" opacity=".5"/>
  <path d="M0 -132 C70 -132 104 -80 104 -10 C104 70 66 128 0 128 C-66 128 -104 70 -104 -10 C-104 -80 -70 -132 0 -132 Z" fill="${SKIN}"/>
  <!-- dark hair (his teaching days): full on the sides, thinner on top with a higher hairline,
       and just a touch of gray at the temples -->
  <path d="M-102 -16 C-116 -70 -100 -118 -60 -134 C-78 -108 -86 -78 -84 -46 C-90 -30 -94 -14 -96 18 C-102 8 -104 -4 -102 -16 Z" fill="${HAIR}"/>
  <path d="M102 -16 C116 -70 100 -118 60 -134 C78 -108 86 -78 84 -46 C90 -30 94 -14 96 18 C102 8 104 -4 102 -16 Z" fill="${HAIR}"/>
  <!-- thinner top: a dark layer with the scalp showing at the front -->
  <path d="M-62 -134 C-30 -152 30 -152 62 -134 C46 -124 26 -118 0 -118 C-26 -118 -46 -124 -62 -134 Z" fill="${HAIR}"/>
  <path d="M-58 -120 C-34 -112 -12 -110 4 -112 C-8 -118 -30 -124 -48 -130 Z" fill="${HAIR}" opacity=".85"/>
  <path d="M-36 -126 C-16 -136 16 -138 40 -130 M-20 -116 C0 -124 24 -124 44 -118" stroke="#4A372D" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
  <!-- a little gray at the temples -->
  <path d="M-92 -44 C-96 -30 -98 -16 -98 -2 C-94 -14 -90 -28 -86 -40 Z" fill="#B9B4AC"/>
  <path d="M92 -44 C96 -30 98 -16 98 -2 C94 -14 90 -28 86 -40 Z" fill="#B9B4AC"/>
  <!-- one faint forehead line -->
  <path d="M-36 -70 C-12 -76 12 -76 36 -70" stroke="${SKIN_D}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>
  <!-- eyebrows -->
  <path d="M-82 -42 C-66 -54 -40 -54 -22 -44" stroke="${HAIR_D}" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M82 -42 C66 -54 40 -54 22 -44" stroke="${HAIR_D}" stroke-width="9" fill="none" stroke-linecap="round"/>
  <!-- smiling eyes -->
  <path d="M-70 -8 C-60 -20 -42 -20 -32 -8" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M70 -8 C60 -20 42 -20 32 -8" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M-74 4 C-68 10 -60 12 -52 12 M74 4 C68 10 60 12 52 12" stroke="${SKIN_D}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <!-- glasses: thin gold rectangular frames -->
  <rect x="-96" y="-32" width="82" height="50" rx="12" fill="#ffffff" fill-opacity=".14" stroke="${FRAME}" stroke-width="5"/>
  <rect x="14" y="-32" width="82" height="50" rx="12" fill="#ffffff" fill-opacity=".14" stroke="${FRAME}" stroke-width="5"/>
  <path d="M-14 -18 C-6 -24 6 -24 14 -18 M-96 -20 L-112 -14 M96 -20 L112 -14" stroke="${FRAME}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <!-- nose -->
  <path d="M-4 -4 C-8 16 -16 32 -24 40 C-14 50 -4 46 0 42 C4 46 14 50 24 40 C16 32 10 16 6 2" fill="${SKIN_D}" opacity=".55"/>
  <!-- cheeks -->
  <circle cx="-66" cy="48" r="18" fill="#E0705A" opacity=".22"/><circle cx="66" cy="48" r="18" fill="#E0705A" opacity=".22"/>
  <!-- big smile -->
  <path d="M-62 60 C-60 66 -58 70 -54 74" stroke="${SKIN_D}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M62 60 C60 66 58 70 54 74" stroke="${SKIN_D}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M-50 64 C-30 72 30 72 50 64 C42 98 22 112 0 112 C-22 112 -42 98 -50 64 Z" fill="#6E2A20"/>
  <path d="M-46 66 C-28 74 28 74 46 66 C44 76 40 82 34 86 C14 90 -14 90 -34 86 C-40 82 -44 76 -46 66 Z" fill="#FFFDF6"/>
  <path d="M-20 100 C-8 106 8 106 20 100 C12 108 -12 108 -20 100 Z" fill="#C4574A"/>`

/** The teacher, centred on (cx, cy), at scale s; with or without his shirt. */
export const teacher = (cx, cy, s, withShirt = true) => `<g transform="translate(${cx} ${cy}) scale(${s})">${withShirt ? shirt : ''}${head}</g>`
