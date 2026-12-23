import { createContext } from 'react'

/** Where a field stands in its `FieldGroup`. Outside one it is both the first and the last. */
export const PlaceContext = createContext({ first: true, last: true })
