// Draws the iOS Profile tab's avatars: `node apps/native/scripts/profile-avatars.mjs` from the repo root.
// A tab icon is an image and the build has no drawing library, so each first character ships as a file.
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const CHARS = '0123456789abcdefghijklmnopqrstuvwxyz'
// One set for both schemes: the glass bar turns light or dark with the page behind it, not with the scheme.
const DISC = '#7b45a8'
const LETTER = '#9360c4'
const out = new URL('../assets/avatar/', import.meta.url)

const svg = (char) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84">
    <circle cx="42" cy="42" r="42" fill="${DISC}" fill-opacity="0.22"/>
    <text x="42" y="57" font-family="Helvetica Neue, Helvetica, Arial" font-weight="700" font-size="44"
      text-anchor="middle" fill="${LETTER}">${char.toUpperCase()}</text>
  </svg>`

for (const char of CHARS)
  await sharp(Buffer.from(svg(char)))
    .png()
    .toFile(new URL(`${char}@3x.png`, out).pathname)

const ident = (char) => `avatar${char.toUpperCase()}`
// Run prettier over the written file.
await writeFile(
  new URL('../src/shell/avatars.ts', import.meta.url),
  `// Written by scripts/profile-avatars.mjs.
// fallow-ignore-file unresolved-import -- Metro resolves a.png to a@3x.png
import type { ImageSourcePropType } from 'react-native'
${[...CHARS].map((c) => `import ${ident(c)} from '../../assets/avatar/${c}.png'`).join('\n')}

/** The Profile tab's avatar by the username's first character in lower case. */
export const AVATARS: Record<string, ImageSourcePropType> = {
${[...CHARS].map((c) => `  ${/\d/.test(c) ? `'${c}'` : c}: ${ident(c)},`).join('\n')}
}
`,
)
