export interface SearchFieldRef {
  blur: () => void
  /** Leaves the search: the field loses its text and the focus. */
  end: () => void
  /** Puts a text into the field, or none, and searches for it. */
  setText: (text: string) => void
}
