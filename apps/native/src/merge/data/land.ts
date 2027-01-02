interface State {
  key?: string
  routes: { key?: string; name?: string; params?: object; state?: State }[]
}

const PAGE = /^routes\/\[id\]\/(index|ascents)$/

/** What makes every page of the route `from`, in every tab, one of the route `to`. The router looks for a page that is
 *  not in front only in the stack named as `target`. */
export const landOn = (state: State, from: readonly string[], to: string) =>
  pagesOf(state, from).map((page) => ({ payload: { params: { id: to } }, type: 'SET_PARAMS', ...page }))

const pagesOf = (state: State, ids: readonly string[]): { source?: string; target?: string }[] =>
  state.routes.flatMap(({ key, name = '', params, state: inner }) => [
    ...(PAGE.test(name) && ids.includes(String((params as undefined | { id?: unknown })?.id))
      ? [{ source: key, target: state.key }]
      : []),
    ...(inner ? pagesOf(inner, ids) : []),
  ])
