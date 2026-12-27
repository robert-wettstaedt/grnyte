/** How a write names a row: by its number, or by its uuid until it is uploaded. */
export const rowRef = ({ id, nid }: { id: string; nid: number }) => (nid > 0 ? String(nid) : id)
