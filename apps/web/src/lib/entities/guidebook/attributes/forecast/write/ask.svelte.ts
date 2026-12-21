import { isOnline } from '$lib/ui/connectivity/online.svelte'
import type { ForecastRefresh } from '../model/dto'
import type { forecastFor } from '../model/resources.svelte'
import { refreshForecast } from './writes'

/** Asks the server for the page's forecast once a visit, when it is due; `pending` while the answer is on its way.
 *  Not again when it fails: each try counts against the region's budget. */
export function askWhenDue(forecast: ReturnType<typeof forecastFor>, page: () => ForecastRefresh) {
  let pending = $state(false)
  let asked: string | undefined
  const due = $derived(forecast.answered && forecast.data.due[page().detail ? 'detail' : 'summary'])

  $effect(() => {
    const args = page()
    const key = `${args.kind}:${args.id}`
    // A page made on this device has no row on the server yet.
    if (!due || !isOnline() || args.id < 0 || key === asked) return
    asked = key
    pending = true
    const end = () => {
      if (asked === key) pending = false
    }
    refreshForecast(args).then(end, end)
  })

  return {
    get pending() {
      return pending
    },
  }
}
