import { reportClientError } from '$lib/infra/logging/capture/report'
import { noteLazyLoadFailure, noteTakeover, retryWorkerInstall } from '$lib/ui/pwa/worker/lazyLoadFailure'
import { trackWorker } from '$lib/ui/pwa/worker/workerStage'
import { dropZeroStorage } from '$lib/ui/pwa/worker/zeroStorage'
import type { HandleClientError } from '@sveltejs/kit'

// Unexpected errors during load / navigation / rendering. Not called for expected
// `error()` throws (404s etc.), which the +error.svelte boundary already handles.
export const handleError: HandleClientError = ({ error }) => {
  reportClientError(error)
  return { message: 'Something went wrong' }
}

// The gap nothing else covers: throws in event handlers, timers, and rejected
// promises never reach handleError or a <svelte:boundary>.
window.addEventListener('unhandledrejection', (event) => reportClientError(event.reason))
window.addEventListener('error', (event) => {
  // Only real JS exceptions carry `error`; resource-load failures (img/script/css)
  // fire here too with no error object. Ignore those to keep the log clean.
  if (event.error != null) reportClientError(event.error)
})

// A page newer than its worker gets its lazy files from the network. Listened for here, not in a
// layout: the first render can be what fails. `registerServiceWorker` reloads once the worker holds them.
window.addEventListener('vite:preloadError', () => {
  noteLazyLoadFailure()
  retryWorkerInstall()
})
navigator.serviceWorker?.addEventListener('controllerchange', noteTakeover)
trackWorker()

// Not awaited: start-up never waits on IndexedDB.
void dropZeroStorage()
