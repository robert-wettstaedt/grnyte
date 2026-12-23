import type { Grade } from '@grnyte/shared/entities/guidebook/grade/label'

const FONT = ['5', '5+', '6A', '6A+', '6B', '6B+', '6C', '6C+', '7A', '7A+', '7B', '7B+']
const V = ['V1', 'V2', 'V3', 'V3', 'V4', 'V4', 'V5', 'V5', 'V6', 'V7', 'V8', 'V8']

export const GRADES: Grade[] = FONT.map((name, i) => ({ FB: `FB ${name}`, id: i + 3, V: V[i] }))
export const COUNTS = new Map(GRADES.map(({ id }, i) => [id, [4, 12, 30, 18, 44, 20, 9, 0, 7, 3, 0, 1][i]]))
