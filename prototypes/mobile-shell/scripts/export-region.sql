-- One JSON value for scripts/scramble-region.mjs. Read-only. Put the sectors' area ids in the first line.
with wanted(id) as (values (1), (2), (3)),
sectors as (
  select a.id, a.name, a.parent_fk from areas a join wanted using (id) where a.deleted_at is null
),
spots as (
  select b.id, b.area_fk, b.name, b.grade_counts, g.lat, g.long, g.estimated,
    (select coalesce(sum(value::int), 0) from jsonb_each_text(b.grade_counts)) as routes
  from blocks b
  join sectors s on s.id = b.area_fk
  join geolocations g on g.id = b.geolocation_fk
  where b.deleted_at is null
),
grades as (
  select area_fk, jsonb_object_agg(grade, routes) as grades
  from (
    select area_fk, key as grade, sum(value::int) as routes
    from spots, jsonb_each_text(grade_counts) group by area_fk, key
  ) per_grade
  group by area_fk
)
select jsonb_build_object(
  'areas', (
    select jsonb_agg(entry) from (
      select jsonb_build_object('id', p.id, 'name', p.name, 'type', 'area', 'parent', null) as entry
      from areas p where p.id in (select parent_fk from sectors)
      union all
      select jsonb_build_object('id', s.id, 'name', s.name, 'type', 'sector', 'parent', s.parent_fk,
        'grades', coalesce(g.grades, '{}'))
      from sectors s left join grades g on g.area_fk = s.id
    ) entries
  ),
  'blocks', (
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'area', area_fk, 'name', name, 'at', jsonb_build_array(long, lat),
      'routes', routes, 'estimated', estimated)), '[]') from spots
  ),
  'parking', (
    select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'at', jsonb_build_array(g.long, g.lat))), '[]')
    from geolocations g
    where g.block_fk is null and g.area_fk in (select id from sectors union select parent_fk from sectors)
  )
) as region;
