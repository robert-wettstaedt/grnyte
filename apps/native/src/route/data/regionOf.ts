/** A row's region as SQL, for a reader of several: a single one would say nothing. */
export const regionOf = (row: string) =>
  `(select g.name from regions g where g.nid = ${row}.region_fk and (select count(*) from regions) > 1) as region`
