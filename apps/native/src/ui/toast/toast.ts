import { m } from '../../paraglide/messages'

// The web's values (`apps/web/src/lib/ui/context/toast/toast.ts`).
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
  /** Once it is gone, by its action, its time, its close button or a newer toast; not while one only covers it. */
  onClose?: (acted: boolean) => void
  title: string
  /** `info` carries no mark: it prompts, such as an Undo, where the others report. */
  type: ToastType
}

export type ToastType = 'error' | 'info' | 'success' | 'warning'

/** `timeout` answers how long a toast may stay, given the time it was made with: a system setting can ask for more. */
export function createToaster({ timeout = async (ms) => ms }: { timeout?: (ms: number) => Promise<number> } = {}) {
  /** The one on screen, then the ones it covers: at most a failure, what waits behind it, and an Undo. */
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
    shown = toasts.slice(0, 1)
    // An Undo was on screen before anything covered it, so its time runs on.
    const seen = toasts.filter((toast, at) => at === 0 || toast.action != null)
    for (const toast of seen) if (!paused && !timers.has(toast.id)) void startTimer(toast)
    for (const listener of listeners) listener()
  }

  const startTimer = async ({ duration, id, type }: Toast) => {
    const timer: { handle?: ReturnType<typeof setTimeout> } = {}
    timers.set(id, timer)
    const asked = duration ?? (type === 'error' ? FAILURE_TOAST_MS : TOAST_MS)
    const ms = Number.isFinite(asked) ? await timeout(asked).catch(() => asked) : asked
    if (!Number.isFinite(ms) || timers.get(id) !== timer || find(id)?.busy === true) return
    timer.handle = setTimeout(() => close(id), ms)
  }

  const stopTimer = (id: number) => clearTimeout(timers.get(id)?.handle)

  const forget = ({ id }: Toast) => {
    stopTimer(id)
    timers.delete(id)
  }

  // Its action has run or still does: closing its toast does not take that back.
  const told = (toast: Toast) => toast.onClose?.(toast.busy)

  const close = (id: number) => {
    const toast = find(id)
    if (toast == null) return
    forget(toast)
    change(toasts.filter((other) => other !== toast))
    told(toast)
  }

  const stopAll = () => {
    for (const id of timers.keys()) stopTimer(id)
    timers.clear()
  }

  const create = (options: ToastOptions) => {
    const id = ++lastId
    // Without a host it is of a session that ended, and the next account's host would show it.
    if (listeners.size === 0) return id
    // Only a newer Undo ends an Undo: anything else covers it for its own time.
    const covered = options.action == null ? toasts.filter(({ action }) => action != null) : []
    // A success right after a failure would hide it.
    const ahead =
      options.action == null && options.type !== 'error'
        ? toasts.filter(({ action, type }) => action == null && type === 'error')
        : []
    const dropped = toasts.filter((toast) => !covered.includes(toast) && !ahead.includes(toast))
    dropped.forEach(forget)
    change([...ahead, { ...options, busy: false, id }, ...covered])
    dropped.forEach(told)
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
        if (clears === before) create({ title: m.error_generic_title(), type: 'error' })
      }
      close(id)
    },
    /** Drops every toast without its `onClose`: the account they speak of is gone. */
    clear: () => {
      clears++
      paused = false
      stopAll()
      change([])
    },
    create,
    dismiss: close,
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
    /** The toast on screen, or none. The same list until it changes. */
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
  action: { label: m.common_undo(), onPress: onUndo },
  duration,
  onClose,
  title: message,
  type: 'info',
})
