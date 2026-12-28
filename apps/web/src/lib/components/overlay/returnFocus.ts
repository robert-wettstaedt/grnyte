/**
 * Call when `panel` opens from `opener`; the result, called when it closes, puts focus back on `opener`, or on the
 * closest thing around it that is still there. Both are noted now, because by then the row holding them may be gone.
 */
export function returnFocus(opener: Element | null, panel: Element | null | undefined): () => void {
  const page = location.pathname
  const targets = [...around(opener), document.querySelector('main')].filter((el) => el instanceof HTMLElement)

  const below = opener?.closest('[role="dialog"]')

  return () => {
    // By then the removed row is out of the DOM and the focus trap has let go. No animation frame: hidden windows get none.
    setTimeout(() => {
      const active = document.activeElement
      // A dialog below this one takes focus back the moment this one closes, to its first control: nobody chose that.
      const left = [panel, below].some((dialog) => dialog?.contains(active))
      const movedOn = active != null && active !== document.body && !left
      if (movedOn || location.pathname !== page) return
      targets.some((el) => el.isConnected && take(el))
    })
  }
}

/** `opener` and what surrounds it. A menu or sheet it sits in ends there and goes on from the button that opens it. */
function* around(opener: Element | null): Generator<Element> {
  for (let el = opener; el != null && el !== document.body; el = el.parentElement) {
    yield el
    if (el.getAttribute('role') !== 'dialog') continue
    const button = openerOf(el)
    if (button != null) yield* around(button)
    return
  }
}

/** The button outside `menu` that names it, or its body, as what it controls. */
function openerOf(menu: Element): Element | undefined {
  return [...document.querySelectorAll('[aria-controls]')].find(
    (button) =>
      !menu.contains(button) && menu.contains(document.getElementById(button.getAttribute('aria-controls') ?? '')),
  )
}

/** Focus `el`, a container too: that one is focusable only until focus moves on, and shows no ring (`app.css`). */
function take(el: HTMLElement): boolean {
  el.focus({ preventScroll: true })
  if (document.activeElement === el) return true
  if (el.hasAttribute('tabindex')) return false

  const restore = () => {
    // Another window came to the front: focus is still here.
    if (document.activeElement === el) return
    el.removeEventListener('blur', restore)
    el.removeAttribute('tabindex')
    delete el.dataset.focusRest
  }
  el.tabIndex = -1
  el.dataset.focusRest = ''
  el.addEventListener('blur', restore)
  el.focus({ preventScroll: true })
  if (document.activeElement === el) return true
  restore()
  return false
}
