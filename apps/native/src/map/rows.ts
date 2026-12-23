/** Compares only the columns that are read: a write to another one hands back the same rows, so nothing is worked out
 *  again. The first column is the row's key. */
export const comparing = <Row>(key: keyof Row, ...columns: (keyof Row)[]) => ({
  compareBy: (row: Row) => JSON.stringify([key, ...columns].map((column) => row[column])),
  keyBy: (row: Row) => String(row[key]),
})
