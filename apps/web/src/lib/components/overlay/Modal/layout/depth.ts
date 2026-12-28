import { getContext, setContext } from 'svelte'

/** What a Modal publishes to whatever its body renders, which can open at several depths and cannot know its own. */
interface Enclosing {
  /** 1 in a sheet on the page, one more per sheet that one sits on. */
  depth: number
  /** Keeps the sheet open against outside presses and Escape until the returned function is called. */
  hold: () => () => void
}

const ENCLOSING = Symbol('enclosing-modal')

/** The sheet this is rendered inside, or undefined out on the page. */
export const getEnclosingModal = (): Enclosing | undefined => getContext<Enclosing | undefined>(ENCLOSING)

export const setEnclosingModal = (enclosing: Enclosing): void => {
  setContext(ENCLOSING, enclosing)
}

/** The scrim's z-index at a depth, its sheet one above. Computed, as sheets nest without a limit; clears z-50. */
export const scrimLevel = (depth: number): number => 60 + depth * 10
