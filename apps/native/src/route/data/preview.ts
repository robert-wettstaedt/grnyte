/** What the route's page shows of its ascents, newest first in both: the rest is on their own page. */
export const previewOf = <T>({ community, mine }: { community: readonly T[]; mine: readonly T[] }) => ({
  community: community.slice(0, 3),
  mine: mine.slice(0, 1),
})
