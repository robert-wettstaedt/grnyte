import { MarkdownText } from '../markdown/text/MarkdownText'
import { aFile } from '../media/stories.fixture'
import type { Ascent } from './ascent'

export const NOW = Date.UTC(2026, 5, 16, 12)

export const anAscent = (ascent: Partial<Ascent> = {}): Ascent => ({
  climber: 'ada lovelace',
  createdAt: Date.UTC(2026, 5, 14, 18),
  createdBy: 2,
  dateTime: Date.UTC(2026, 5, 14),
  files: [],
  gradeFk: 16,
  humidity: 45,
  id: 1,
  notes: 'Left heel is the key, **dry** conditions needed.',
  pending: false,
  rating: 2,
  regionFk: 1,
  temperature: 8,
  type: 'flash',
  uuid: 'a1',
  ...ascent,
})

export const photos = (count: number) =>
  Array.from({ length: count }, (_, index) => aFile({ id: `photo-${index}`, ofAscent: true }))

export const renderNote = (markdown: string, preview: boolean) => (
  <MarkdownText grades={[]} markdown={markdown} preview={preview} />
)
