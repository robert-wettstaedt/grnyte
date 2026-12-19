export interface Grade {
  FB: string | undefined
  id: number
  V: string | undefined
}
export type EntityType = 'areas' | 'blocks' | 'routes' | 'users'
const COLORS = ['#fde2a3', '#fa815f', '#c43c75', '#701f81'] as const
export const getGradeColor = (grade: { id: number }): string =>
  COLORS[grade.id <= 6 ? 0 : grade.id <= 13 ? 1 : grade.id <= 18 ? 2 : 3]
const label = (s: string) => () => s
export const m = {
  reference_areaNotFound: label('Area not found'),
  reference_blockNotFound: label('Block not found'),
  reference_routeNotFound: label('Route not found'),
  reference_userNotFound: label('User not found'),
  reference_areaUnavailable: label('Area unavailable offline'),
  reference_blockUnavailable: label('Block unavailable offline'),
  reference_routeUnavailable: label('Route unavailable offline'),
  reference_userUnavailable: label('User unavailable offline'),
}
