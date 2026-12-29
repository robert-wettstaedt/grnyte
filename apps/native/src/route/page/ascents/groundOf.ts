interface Held {
  ground: number
  /** Of the row itself. */
  height: number
  id: string
}

/**
 * The ground behind the last row. A new one is as high as the row, since "See all" is still on its way there. The only
 * row of its group takes the place of another: a higher ground than that one's would show above the group. A row that
 * opens or closes covers itself.
 */
export function groundOf(held: Held, { first, height, id }: { first: boolean; height: number; id: string }): Held {
  if (held.id === id && held.height === height) return held
  const most = held.id === id ? held.ground : first ? held.height : height
  return { ground: Math.min(most, height), height, id }
}
