export interface FirstAscent {
  /** Of the route. */
  id: number
  year: null | number
}

/** The routes of every first ascensionist linked to the account ?1, the latest year first. SQLite puts no year last. */
export const FIRST_ASCENTS_SQL = `select r.nid as id, r.first_ascent_year as year
  from users u
    join first_ascensionists fa on fa.user_fk = u.nid
    join routes_to_first_ascensionists link on link.first_ascensionist_fk = fa.nid
    join routes r on r.nid = link.route_fk
  where u.auth_user_fk = ?1
  group by r.nid order by r.first_ascent_year desc, r.nid`
