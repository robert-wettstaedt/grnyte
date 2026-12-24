import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'

/** The grade scale a new profile starts with: Fontainebleau where the app speaks German, else the V scale. */
export const defaultScale = (locale: string): GradingScale => (locale === 'de' ? 'FB' : 'V')
