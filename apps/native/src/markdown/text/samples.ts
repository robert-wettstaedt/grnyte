import type { MarkdownGrade } from '@grnyte/shared/markdown/remark-grades'
import { encodeReferencePayload, type ReferenceType } from '@grnyte/shared/markdown/remark-references'

/** One grade per colour band, with both scales. */
export const GRADES: MarkdownGrade[] = [
  { FB: 'FB 4+', id: 3, V: 'V0+' },
  { FB: 'FB 6A', id: 10, V: 'V3' },
  { FB: 'FB 7A', id: 14, V: 'V6' },
  { FB: 'FB 9A+', id: 24, V: 'V17' },
]

const ref = (type: ReferenceType, id: number, name: string) => `!${type}:${id}:${encodeReferencePayload(name)}!`

/** What the tests and the stories draw: every element the PWA renders, and what it refuses. */
export const SAMPLES = {
  basic:
    '# Heading\n\nSome *em* and **strong** text with `code`.\n\n- one\n- two\n  - nested\n\n3. third\n4. fourth\n\n> quote\n\n---\n\nLine  \nbreak, and a line\nthat goes on.\n\n```\nlet a = 1\n  let b\n```',
  gfm: '| Grade | Name |\n|:--|--:|\n| 6A | Foo |\n\n~~struck~~ www.example.com https://example.org/a\n\n- [x] done\n- [ ] todo\n\nNote[^b], more[^a], again[^b].\n\n[^a]: The second note.\n[^b]: The *first* note.',
  grades: 'Start is 6A, the top is 7a. Also V17 and FB 4+. Not in 4+ Stunden. Edge: (V3).',
  refs: `See ${ref('routes', 12, 'Łysa Góra 🧗')} on ${ref('blocks', 3, 'Big Boulder')} by ${ref('users', 7, 'anna')}. Gone: ${ref('areas', 9, '\u0000')}. Offline: ${ref('routes', 4, '\u0001')}.`,
  unsafe:
    '[click](javascript:alert(1)) [ok](https://a.example) ![pic](data:image/png;base64,AA) [x][i] [y][j]\n\n[i]: JAVASCRIPT:alert(2)\n[j]: https://b.example\n\n<script>alert(3)</script>\n\nsome <b>raw</b> text',
}
