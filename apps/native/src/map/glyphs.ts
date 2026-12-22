import { Directory, File, Paths } from 'expo-file-system'
import glyphs from '../../assets/glyphs.json'

/** The one font of the map's names: Roboto 600, built by `scripts/glyphs.mjs`. */
export const NAME_FONT = ['name']

// MapLibre asks for 256 characters at a time and holds a name back for good when one range fails to load.
const RANGES = Array.from({ length: 256 }, (_, i) => `${i * 256}-${i * 256 + 255}`)
const packed: Record<string, string | undefined> = glyphs
/** Changes with the font, so a new build writes its own. */
const VERSION = String(Object.values(glyphs).reduce((sum, range) => sum + range.length, 0))

let url: string | undefined

/** Where MapLibre reads the glyphs: written to the documents folder once, because it takes a web or file address and
 *  the bundle has neither. No network, so names draw offline. */
export function glyphsUrl(): string {
  if (url != null) return url
  const folder = new Directory(Paths.document, 'glyphs', NAME_FONT[0])
  const stamp = new File(folder, 'version')
  if (!stamp.exists || stamp.textSync() !== VERSION) {
    folder.create({ idempotent: true, intermediates: true })
    for (const range of RANGES) {
      const file = new File(folder, `${range}.pbf`)
      file.create({ overwrite: true })
      // A range without glyphs is an empty file, which reads as an empty answer.
      file.writeSync(packed[range] ?? '', { encoding: 'base64' })
    }
    stamp.create({ overwrite: true })
    stamp.writeSync(VERSION)
  }
  return (url = `${new Directory(Paths.document, 'glyphs').uri.replace(/\/$/, '')}/{fontstack}/{range}.pbf`)
}
