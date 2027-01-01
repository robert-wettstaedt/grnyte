import type { Transaction } from '@powersync/common'

/** The area chain from the top down, as the server's `areaAncestry`. */
export async function areaChain(tx: Pick<Transaction, 'getOptional'>, areaNid: number) {
  const chain: number[] = []
  let current: null | number = areaNid
  while (current != null && !chain.includes(current)) {
    chain.unshift(current)
    const area: null | { parent_fk: null | number } = await tx.getOptional(
      'select parent_fk from areas where nid = ?',
      [current],
    )
    current = area?.parent_fk ?? null
  }
  return chain
}
