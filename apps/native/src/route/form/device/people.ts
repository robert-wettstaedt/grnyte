/** The first ascensionists of region ?1, with the usernames that are on the device. */
export const PEOPLE_SQL = `select fa.name, fa.user_fk as userFk, u.username from first_ascensionists fa
  left join users u on u.nid = fa.user_fk where fa.region_fk = ? order by fa.nid`
