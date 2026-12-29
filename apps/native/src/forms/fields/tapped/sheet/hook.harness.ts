import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'

/** Draws a hook, and once more with each call of what it returns. */
export function draw(useHook: () => void) {
  function Field() {
    useHook()
    return null
  }
  const root = createRoot(document.createElement('div'))
  const render = () => act(() => root.render(createElement(Field, { key: 'field' })))
  render()
  return render
}
