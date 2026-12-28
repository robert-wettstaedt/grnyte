interface State {
  index?: number
  routes: { key?: string; name?: string; state?: State }[]
}

/** Whether a form or a page is over the tabs. */
export function isCovered(state: State): boolean {
  const stack = stackOfTabs(state)
  return stack != null && !isTabs(front(stack))
}

/** The key of the page in front in the tab in front. A form or a page over the tabs changes nothing. */
export function topOfTab(state: State): string | undefined {
  const tabs = stackOfTabs(state)?.routes.find(isTabs)
  return tabs && deepest(tabs)
}

const isTabs = ({ name }: State['routes'][number]) => name === '(tabs)'
const front = ({ index, routes }: State) => routes[index ?? routes.length - 1]

function deepest({ key, state }: State['routes'][number]): string | undefined {
  return state == null ? key : deepest(front(state))
}

/** The stack that holds the tabs: below the root the router may put around the app. */
function stackOfTabs(state: State): State | undefined {
  if (state.routes.some(isTabs)) return state
  const root = state.routes.find(({ name }) => name === '__root')
  return root?.state && stackOfTabs(root.state)
}
