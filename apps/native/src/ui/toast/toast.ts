import en from '@grnyte/shared/messages/en'

// The web's values (`apps/web/src/lib/ui/context/toast/toast.ts`).
const MAX_VISIBLE = 3
const TOAST_MS = 5000
const FAILURE_TOAST_MS = 8000

export type Toast = ToastOptions & {
  /** Its action is running: it stays open and takes no second press. */
  busy: boolean
  id: number
}

export type ToastOptions = {
  action?: { label: string; onPress: () => unknown }
  /** In ms; `Infinity` keeps it until it is closed. Without one, 8 s for an error and 5 s for the rest. */
  duration?: number
  /** Once it is gone, by its action, its time or its close button. */
  onClose?: (acted: boolean) => void
  title: string
  /** `info` carries no mark: it prompts, such as an Undo, where the others report. */
  type: ToastType
}

export type ToastType = 'error' | 'info' | 'success' | 'warning'

/** `timeout` answers how long a toast may stay, given the time it was made with: a system setting can ask for more. */
export function createToaster({ timeout = async (ms) => ms }: { timeout?: (ms: number) => Promise<number> } = {}) {
  let toasts: readonly Toast[] = []
  let shown: readonly Toast[] = []
  let lastId = 0
  let clears = 0
  let paused = false
  const timers = new Map<number, { handle?: ReturnType<typeof setTimeout> }>()
  const listeners = new Set<() => void>()

  const find = (id: number) => toasts.find((toast) => toast.id === id)

  const change = (next: readonly Toast[]) => {
    toasts = next
    shown = toasts.slice(0, MAX_VISIBLE)
    for (const toast of shown) if (!paused && !timers.has(toast.id)) void startTimer(toast)
    for (const listener of listeners) listener()
  }

  const startTimer = async ({ duration, id, type }: Toast) => {
    const timer: { handle?: ReturnType<typeof setTimeout> } = {}
    timers.set(id, timer)
    const asked = duration ?? (type === 'error' ? FAILURE_TOAST_MS : TOAST_MS)
    const ms = Number.isFinite(asked) ? await timeout(asked).catch(() => asked) : asked
    if (!Number.isFinite(ms) || timers.get(id) !== timer || find(id)?.busy === true) return
    timer.handle = setTimeout(() => close(id, false), ms)
  }

  const stopTimer = (id: number) => clearTimeout(timers.get(id)?.handle)

  const close = (id: number, acted: boolean) => {
    const toast = find(id)
    if (toast == null) return
    stopTimer(id)
    timers.delete(id)
    change(toasts.filter((other) => other !== toast))
    // A running action is not taken back by closing its toast.
    toast.onClose?.(acted || toast.busy)
  }

  const stopAll = () => {
    for (const id of timers.keys()) stopTimer(id)
    timers.clear()
  }

  const create = (options: ToastOptions) => {
    const id = ++lastId
    // Without a host it is of a session that ended, and the next account's host would show it.
    if (listeners.size === 0) return id
    const waiting = [...toasts.slice(MAX_VISIBLE), { ...options, busy: false, id }]
    // A waiting failure goes first, as on the web: an Undo ahead of it may never leave.
    waiting.sort((a, b) => Number(b.type === 'error') - Number(a.type === 'error'))
    change([...toasts.slice(0, MAX_VISIBLE), ...waiting])
    return id
  }

  return {
    /** Runs a toast's action and closes it once that is done. A failed one says so in a toast of its own. */
    act: async (id: number) => {
      const toast = find(id)
      if (toast?.action == null || toast.busy) return
      const before = clears
      stopTimer(id)
      change(toasts.map((other) => (other === toast ? { ...toast, busy: true } : other)))
      try {
        await toast.action.onPress()
      } catch (cause) {
        console.error('[toast] action failed', cause)
        // Not once the toasts were cleared: whoever pressed it is gone.
        if (clears === before) create({ title: en.error_generic_title, type: 'error' })
      }
      close(id, true)
    },
    /** Drops every toast without its `onClose`: the account they speak of is gone. */
    clear: () => {
      clears++
      paused = false
      stopAll()
      change([])
    },
    create,
    dismiss: (id: number) => close(id, false),
    /** Stops every toast's time while nobody sees it. */
    pause: () => {
      paused = true
      stopAll()
    },
    /** Gives each toast its full time again. */
    resume: () => {
      paused = false
      change(toasts)
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** The toasts on screen, oldest first. The same list until one changes. */
    visible: () => shown,
  }
}

/** "<message> · Undo". It stays until it is closed unless `duration` says otherwise, as on the web. */
export const undoToast = ({
  duration = Number.POSITIVE_INFINITY,
  message,
  onClose,
  onUndo,
}: {
  duration?: number
  message: string
  onClose?: (undone: boolean) => void
  onUndo: () => unknown
}): ToastOptions => ({
  action: { label: en.common_undo, onPress: onUndo },
  duration,
  onClose,
  title: message,
  type: 'info',
})
