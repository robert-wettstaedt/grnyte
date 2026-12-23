let registration: 'pending' | ServiceWorkerRegistration | undefined = 'pending'

export type WorkerStage = 'active' | 'first-install' | 'none' | 'unknown' | 'updating'

export function setWorkerRegistration(value: ServiceWorkerRegistration | undefined): void {
  registration = value
}

/** Looks the registration up at start-up: a report from the first render is sent before any layout mounts. */
export function trackWorker(): void {
  if (!('serviceWorker' in navigator)) {
    return
  }

  void navigator.serviceWorker
    .getRegistration()
    .then((found) => {
      if (registration === 'pending') registration = found
    })
    .catch(() => {})
}

export function workerStage(): WorkerStage {
  // Firefox private windows and non-secure contexts have no `navigator.serviceWorker`.
  if (!('serviceWorker' in navigator)) {
    return 'none'
  }

  const controlled = navigator.serviceWorker.controller != null

  if (registration === 'pending') {
    return controlled ? 'unknown' : 'none'
  }

  if (registration?.installing != null) {
    return controlled ? 'updating' : 'first-install'
  }

  return controlled ? 'active' : 'none'
}
