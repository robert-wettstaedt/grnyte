import { refusalOf } from '../apps/web/src/lib/entities/guidebook/attributes/forecast/provider/refusal'
import {
  CONDICASTER_API,
  condicasterHeaders,
} from '../apps/web/src/lib/entities/guidebook/attributes/forecast/provider/schema'

/** Whether CondiCaster accepts the key, asked at the one endpoint that costs nothing from the daily allowance.
 *  No key is only a warning: the app then shows no forecast. So is a 403: the API answers a wrong key with 401. */
export async function checkCondicaster(key: string): Promise<{ level: 'fail' | 'ok' | 'warn'; message: string }> {
  if (key === '') return { level: 'warn', message: 'CONDICASTER_API_KEY is not set, no region shows a forecast' }

  const response = await fetch(`${CONDICASTER_API}/developer/usage`, {
    headers: condicasterHeaders(key),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  const answer = response == null ? 'no answer' : refusalOf(response)
  if (response?.status === 403)
    return {
      level: 'warn',
      message: `CondiCaster refused the request without saying whether the key is valid: ${answer}`,
    }

  const message = 'CONDICASTER_API_KEY is accepted by the CondiCaster API'
  return response?.status === 200 ? { level: 'ok', message } : { level: 'fail', message: `${message}, got ${answer}` }
}
