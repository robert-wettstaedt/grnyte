import { isOnline } from '$lib/ui/connectivity/online.svelte'
import type { ForecastRefresh } from '../model/dto'
import type { forecastFor } from '../model/resources.svelte'
import { refreshForecast } from './writes'

/** Asks the server for the page's forecast when it is due; `page` answers none while the region has it off. `pending`
 *  until the answer is here. Not again when it fails: each try counts against the region's budget. */
export function askWhenDue(forecast: ReturnType<typeof forecastFor>, page: () => ForecastRefresh | undefined) {
  let running = $state<string>()
  let asked = $state<string>()

  const key = $derived.by(() => {
    const args = page()
    return args && `${args.kind}:${args.id}`
  })
  // Asked for once per day and state of the data. Not once per time it falls due: the server's claim ends that for a minute,
  // also when the fetch then fails.
  const version = $derived.by(() => {
    const { daysFetchedAt, hoursFetchedAt, today } = forecast.data
    return [key, today, hoursFetchedAt, daysFetchedAt].join()
  })
  const next = $derived.by(() => {
    const args = page()
    // A page made on this device has no row on the server yet.
    if (args == null || args.id < 0 || !isOnline() || !forecast.answered || version === asked) return undefined
    return forecast.data.due[args.detail ? 'detail' : 'summary'] ? args : undefined
  })

  $effect(() => {
    if (key == null) asked = undefined
    if (next == null || running === key) return
    const [args, page] = [next, key]
    asked = version
    running = page
    const end = () => {
      if (running === page) running = undefined
    }
    refreshForecast(args).then(end, end)
  })

  return {
    get pending() {
      return key != null && (running === key || next != null)
    },
  }
}
