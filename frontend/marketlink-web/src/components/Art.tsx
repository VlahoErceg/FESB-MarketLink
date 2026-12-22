import { useState, type ReactNode } from 'react'

// Crteži zamjenjuju emoji. Samo prikaz: podaci (product.image) ostaju isti.
// Boja linija je currentColor, a naglasak (.acc) uzima --art-accent iz kartice.
const drawings: Record<string, ReactNode> = {
  '🎧': (
    <>
      <path d="M24 78V62a36 36 0 0 1 72 0v16" />
      <rect className="acc" x="14" y="66" width="20" height="34" rx="9" />
      <rect className="acc" x="86" y="66" width="20" height="34" rx="9" />
    </>
  ),
  '🪑': (
    <>
      <path d="M36 26h48a8 8 0 0 1 8 8v30H28V34a8 8 0 0 1 8-8z" />
      <rect className="acc" x="14" y="50" width="18" height="38" rx="9" />
      <rect className="acc" x="88" y="50" width="18" height="38" rx="9" />
      <path d="M30 64h60v22a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6z" />
      <path d="M38 92l-4 14M82 92l4 14" />
    </>
  ),
  '👜': (
    <>
      <path d="M24 46h72l6 52a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" />
      <path d="M44 46v-8a16 16 0 0 1 32 0v8" />
      <path d="M21 64h78" />
      <rect className="acc" x="52" y="58" width="16" height="13" rx="3" />
    </>
  ),
  '📚': (
    <>
      <rect x="18" y="82" width="84" height="18" rx="3" />
      <rect className="acc" x="24" y="62" width="76" height="18" rx="3" />
      <rect x="26" y="40" width="70" height="18" rx="3" transform="rotate(-6 60 49)" />
      <path d="M34 82v18M42 62v18" />
    </>
  ),
  '📷': (
    <>
      <rect x="14" y="40" width="92" height="58" rx="9" />
      <path d="M38 40l6-10h32l6 10" />
      <circle cx="60" cy="69" r="21" />
      <circle className="acc" cx="60" cy="69" r="11" />
      <circle cx="94" cy="52" r="3" />
    </>
  ),
  '🏺': (
    <>
      <path d="M46 22h28v12c0 8 18 16 18 36 0 20-14 32-32 32S28 90 28 70c0-20 18-28 18-36z" />
      <path className="accs" d="M31 64h58M30 76h60" />
      <path d="M52 22v-4h16v4" />
    </>
  ),
  '👟': (
    <>
      <path d="M12 79V58c12-1 22-6 28-16l12 8c5 4 12 6 20 7l22 6c10 3 14 8 14 16v9H12z" />
      <path className="acc" d="M12 58c4 0 8-1 12-3v24H12z" />
      <path d="M12 79h96M46 48l6 10M54 52l6 10M62 55l6 10" />
    </>
  ),
  '🎾': (
    <>
      <g transform="rotate(35 60 60)">
        <ellipse cx="60" cy="44" rx="24" ry="30" />
        <path strokeWidth="1.2" d="M48 18v52M60 14v60M72 18v52M39 30h42M36 44h48M39 58h42" />
        <path d="M50 70l10 14 10-14" />
        <rect className="acc" x="55" y="84" width="10" height="26" rx="4" />
      </g>
      <circle className="acc" cx="96" cy="92" r="10" />
      <path d="M89 87c4 2 4 8 0 12" />
    </>
  ),
  '📖': (
    <>
      <path d="M60 34C46 28 30 28 18 32v58c12-4 28-4 42 2 14-6 30-6 42-2V32c-12-4-28-4-42 2z" />
      <path d="M60 34v58M28 44c8-1 16 0 24 3M28 56c8-1 16 0 24 3M68 47c8-3 16-4 24-3M68 59c8-3 16-4 24-3" />
      <path className="acc" d="M80 30v20l5-4 5 4V31z" />
    </>
  ),
  '📸': (
    <>
      <rect x="16" y="38" width="88" height="62" rx="8" />
      <rect x="30" y="26" width="24" height="12" rx="2" />
      <circle cx="60" cy="70" r="19" />
      <circle className="acc" cx="60" cy="70" r="9" />
      <rect className="acc" x="84" y="46" width="12" height="7" rx="1.5" />
      <path d="M16 90h88" />
    </>
  ),
  '🚲': (
    <>
      <circle cx="30" cy="80" r="20" />
      <circle cx="90" cy="80" r="20" />
      <path d="M30 80l20-30h28l12 30M50 50l12 30H30M62 80l16-30" />
      <path d="M44 44h14M78 50l-4-10h10" />
      <circle className="acc" cx="62" cy="80" r="4" />
    </>
  ),
  '💡': (
    <>
      <path className="acc" d="M38 24h44l10 34H28z" />
      <path d="M60 58v36" />
      <path d="M40 104a20 8 0 0 1 40 0z" />
    </>
  ),
  '🧺': (
    <>
      <path d="M20 52h80l-10 48a6 6 0 0 1-6 5H36a6 6 0 0 1-6-5z" />
      <path d="M40 52c0-26 40-26 40 0" />
      <path className="accs" d="M34 72h52M38 88h44" />
    </>
  ),
  default: (
    <>
      <path d="M60 22l36 18v40L60 98 24 80V40z" />
      <path className="acc" d="M24 40l36 18 36-18-36-18z" />
      <path d="M60 58v40" />
    </>
  ),
}
drawings['📦'] = drawings.default

// Ako u public/images/products/ postoji fotografija (npr. slusalice.jpg), prikazuje se ona.
// Ako ne postoji, ostaje crtež. Ništa drugo se ne mijenja.
const photoNames: Record<string, string> = {
  '🎧': 'slusalice', '🪑': 'fotelj', '👜': 'torba', '📚': 'knjige', '📷': 'fotoaparat', '🏺': 'vaza',
  '👟': 'tenisice', '🎾': 'reket', '📖': 'knjiga', '📸': 'polaroid', '🚲': 'bicikl', '💡': 'lampa',
}

export function Art({ glyph, plain = false }: { glyph: string; plain?: boolean }) {
  const key = glyph.replace(/\uFE0F/g, '')
  const name = plain ? undefined : photoNames[key]
  const [loaded, setLoaded] = useState<string>()
  const hasPhoto = Boolean(name) && loaded === name
  return (
    <>
      <svg className="art" style={hasPhoto ? { display: 'none' } : undefined} viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {drawings[key] ?? drawings.default}
      </svg>
      {name && <img key={name} className={hasPhoto ? 'art-photo' : 'art-photo-wait'} src={`/images/products/${name}.jpg`} alt="" onLoad={() => setLoaded(name)} onError={() => setLoaded(undefined)} />}
    </>
  )
}
