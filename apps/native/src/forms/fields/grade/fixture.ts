import type { Grade } from '@grnyte/shared/entities/guidebook/grade/label'

const RUNGS =
  '3:VB 4:V0- 4+:V0 5:V1 5+:V2 6A:V3 6A+:V3 6B:V4 6B+:V4 6C:V5 6C+:V5 7A:V6 7A+:V7 7B:V8 7B+:V8 7C:V9 7C+:V10 8A:V11 8A+:V12 8B:V13 8B+:V14 8C:V15 8C+:V16 9A:V17'

/** The whole ladder, for stories: every colour band, and V grades that cover two Font grades. */
export const FONT_LADDER: Grade[] = RUNGS.split(' ').map((rung, id) => {
  const [font, v] = rung.split(':')
  return { FB: `FB ${font}`, id, V: v }
})
