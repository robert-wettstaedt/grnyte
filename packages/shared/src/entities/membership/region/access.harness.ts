/** A membership of `regionFk` holding exactly the permissions passed. */
export const userRegion = (regionFk: number, ...permissions: string[]) => ({ permissions, regionFk })
