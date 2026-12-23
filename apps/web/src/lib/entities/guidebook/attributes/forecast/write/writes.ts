import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { ForecastRefresh } from '../model/dto'

/** Asks the server to make a page's forecast fresh. The answer carries nothing: the rows arrive by sync, before or
 *  after it, and a refusal leaves the page as it is. */
export const refreshForecast = (args: ForecastRefresh) => write(mutators.forecast.refresh(args))
