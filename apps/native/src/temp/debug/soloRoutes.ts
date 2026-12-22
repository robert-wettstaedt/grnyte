interface Member {
  is_active: null | number
  region_fk: null | number
  user_fk: null | number
}

/**
 * The routes the test ascent may use: those of regions whose only active member is `me` (the account's `users`
 * id), so nobody else is told of it. None until the stream that carries the other members has synced.
 */
export function soloRoutes<Route extends { region_fk: null | number }>({
  activitySynced,
  me,
  members,
  routes,
}: {
  activitySynced: boolean
  me: number | undefined
  members: Member[]
  routes: Route[]
}): Route[] {
  if (!activitySynced || me == null) return []
  const active = members.filter((member) => member.is_active === 1)
  const shared = new Set(active.filter((member) => member.user_fk !== me).map((member) => member.region_fk))
  const solo = new Set(active.map((member) => member.region_fk).filter((region) => !shared.has(region)))
  return routes.filter((route) => solo.has(route.region_fk))
}
