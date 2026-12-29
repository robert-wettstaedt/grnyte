import { useLayoutEffect, useRef, useState } from 'react'
import type { HostInstance } from 'react-native'
import { groundOf } from './groundOf'

/**
 * The height of the ground behind the last row `id`, known before anything of a new one is drawn. `first`: it is the
 * only row of its group. Every row takes its `rowProps`.
 */
export function useGround(id: string, first: boolean) {
  const [held, setHeld] = useState({ ground: 0, height: 0, id: '' })
  // One per row: an animated view takes its ref only when it mounts, and an older row can become the last.
  const nodes = useRef(new Map<string, HostInstance>())
  const measure = () =>
    nodes.current
      .get(id)
      ?.measure((_x, _y, _width, height) => setHeld((before) => groundOf(before, { first, height, id })))
  useLayoutEffect(measure)
  const rowProps = (row: string) => ({
    onLayout: row === id ? measure : undefined,
    ref: (node: HostInstance | null) => {
      if (node) nodes.current.set(row, node)
      else nodes.current.delete(row)
    },
  })
  return { height: held.ground, rowProps }
}
