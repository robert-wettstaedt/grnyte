interface Row {
  filtered: boolean
  focused: boolean
  placeOpen: boolean
  search: string
}

/** Whether the map shows its search and filter: always, but for an open place on a map that nothing narrows. */
export const rowShown = ({ filtered, focused, placeOpen, search }: Row): boolean =>
  !placeOpen || focused || filtered || search.trim() !== ''
