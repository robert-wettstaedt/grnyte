/** True when nav shortcuts should stay inert: a modifier is held, the user is typing in a form
 *  field, or focus is in a dialog that does not own the nav. Shared by the sheet's j/l handler and
 *  page-level keys. */
export function isNavKeyExempt(event: KeyboardEvent) {
  return event.metaKey || event.ctrlKey || event.altKey || isTypingInField(event) || isInOtherDialog(event)
}

/** True when the user is typing in a form field, so keyboard shortcuts should stay inert. Shared by
 *  window-level keydown handlers (the sheet nav, the topo editor) that must not hijack keys mid-edit. */
export function isTypingInField(event: KeyboardEvent): boolean {
  const target = event.target
  return target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]') != null
}

/** A dialog traps focus, so a key from inside one is meant for it; `data-sheet-nav` marks the sheet that pages. */
function isInOtherDialog(event: KeyboardEvent): boolean {
  const target = event.target
  const dialog = target instanceof HTMLElement ? target.closest('[role="dialog"]') : null
  return dialog != null && !dialog.hasAttribute('data-sheet-nav')
}
