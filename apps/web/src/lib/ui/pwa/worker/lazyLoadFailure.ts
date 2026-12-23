let failed = false
let tookOver = false
let retrying = false

/**
 * After a lazy file failed, a worker that took over since holds it. A failed import can stay failed
 * for the life of the document, so a page that is not the error page gets a full load next.
 */
export function lazyLoadRecovery(showsErrorPage: boolean): 'full-load-next' | 'none' | 'reload' {
  if (!failed || !tookOver) {
    return 'none'
  }

  return showsErrorPage ? 'reload' : 'full-load-next'
}

export function noteLazyLoadFailure(): void {
  failed = true
}

export function noteTakeover(): void {
  tookOver = true
}

export function retryWorkerInstall(): void {
  if (retrying || !('serviceWorker' in navigator)) {
    return
  }

  retrying = true
  void navigator.serviceWorker
    .getRegistration()
    .then((found) => found?.update())
    .catch(() => {})
    .finally(() => {
      retrying = false
    })
}
