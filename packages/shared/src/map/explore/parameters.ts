import type { RouteFilter } from '#map/explore/filter'

const jsonList = (values?: readonly unknown[]) => (values?.length ? JSON.stringify(values) : null)

/** The parameters of the route queries' shared filter (`ROUTE_MAP_SQL`), in order. */
export const filterParameters = (
  filter: RouteFilter,
  within: { areaToken?: string; regionFk?: number } = {},
): (null | number | string)[] =>
  [
    within.regionFk,
    within.areaToken,
    filter.minGrade,
    filter.maxGrade,
    filter.minRating,
    jsonList(filter.tags),
    jsonList(filter.firstAscensionists),
    filter.hasTopo ? 1 : null,
    filter.hasBeta ? 1 : null,
  ].map((value) => value ?? null)
