import { CONDICASTER_API } from '../apps/web/src/lib/entities/guidebook/attributes/forecast/provider/schema'

/** Whether CondiCaster accepts the key, asked at the one endpoint that costs nothing from the daily allowance.
 *  No key is only a warning: the app then shows no forecast. */
export async function checkCondicaster(key: string): Promise<{ level: 'fail' | 'ok' | 'warn'; message: string }> {
  if (key === '') return { level: 'warn', message: 'CONDICASTER_API_KEY is not set, no region shows a forecast' }

  const response = await fetch(`${CONDICASTER_API}/developer/usage`, {
    headers: { authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(10_000),
  }).catch(() => Response.error())
  return {
    level: response.status === 200 ? 'ok' : 'fail',
    message: 'CONDICASTER_API_KEY is accepted by the CondiCaster API',
  }
}
