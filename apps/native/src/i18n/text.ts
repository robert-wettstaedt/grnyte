import en from '@grnyte/shared/messages/en'
import { fill } from '../auth/message'

// shortcut: the English forms, until the language runtime formats a plural (#1301).
export function routesText(count: number): string {
  const { 'countPlural=one': one, 'countPlural=other': other } = en.routes_routesCount[0].match
  return fill(count === 1 ? one : other, { count })
}
