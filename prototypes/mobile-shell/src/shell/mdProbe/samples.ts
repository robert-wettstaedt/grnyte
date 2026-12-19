import type { Grade } from './stubs'
import { encodeReferencePayload } from './remark-references'

export const GRADES: Grade[] = [
  { id: 5, FB: '5', V: 'V1' },
  { id: 6, FB: '5+', V: 'V2' },
  { id: 10, FB: '6A', V: 'V3' },
  { id: 11, FB: '6A+', V: 'V3' },
  { id: 18, FB: '7C', V: 'V9' },
  { id: 24, FB: 'FB 9A+', V: 'V17' },
]

const ref = (t: string, id: number, name: string) => `!${t}:${id}:${encodeReferencePayload(name)}!`

export const SAMPLES: Record<string, string> = {
  basic: '# Heading\n\nSome *em* and **strong** text with `code`.\n\n- one\n- two\n  - nested\n\n1. first\n2. second\n\n> quote\n\n---\n\nLine  \nbreak',
  gfm: '| Grade | Name |\n|:--|--:|\n| 6A | Foo |\n\n~~struck~~ www.example.com https://grnyte.rocks\n\n- [x] done\n- [ ] todo\n\nFootnote[^1].\n\n[^1]: The note.',
  grades: 'Start is 6A+, the top is 7c. Also V9 and 9A+ and 6a. Not in 4+ Stunden or 5 Minuten. Edge: 6A+6A, (V3).',
  refs: `See ${ref('routes', 12, 'Łysa Góra 🧗')} on ${ref('blocks', 3, 'Big Boulder')} by ${ref('users', 7, 'anna')}. Gone: ${'!areas:9:' + encodeReferencePayload(String.fromCharCode(0)) + '!'}. Offline: ${'!routes:4:' + encodeReferencePayload(String.fromCharCode(1)) + '!'}. Bad payload: !routes:5:@@@!`,
  unsafe: '[click](javascript:alert(1)) [ok](https://a.b) ![img](data:image/png;base64,AA) [x][i]\n\n[i]: JAVASCRIPT:alert(2)\n\n<script>alert(3)</script> <b>raw</b>',
}
