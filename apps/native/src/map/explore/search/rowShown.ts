interface Row {
  filtered: boolean
  focused: boolean
  placeOpen: boolean
  search: string
  /** An iPad's tabs stand in the row. */
  withTabs: boolean
}

/** Whether the map shows its search and filter: always, but for an open place on a map that nothing narrows. */
export const rowShown = ({ filtered, focused, placeOpen, search, withTabs }: Row): boolean =>
  !placeOpen || withTabs || focused || filtered || search.trim() !== ''
