import { EVENT_CARD, storedCard } from '@grnyte/shared/powersync/cardTree'
import type { Api } from '../../../auth/api'
import type { FeedQuestion } from '../feed'
import type { Asked } from './older'
import { rowOf, type Row } from './place'

/** The rows, or why there are none: `offline` when the call got no answer. */
export type OlderAnswer = { problem: 'failed' | 'offline' } | { rows: Row[] }

type Deps = { api: Api; session: () => Promise<string | undefined> }

/** Events a device does not hold, from the app server's `listEvents`, as the cards a device stores. */
export const createOlderEvents =
  ({ api, session }: Deps) =>
  async (question: Asked & FeedQuestion): Promise<OlderAnswer> => {
    // It throws while the key store is locked.
    const token = await session().catch(() => undefined)
    if (token == null) return { problem: 'failed' }
    const answer = await api<{ data: unknown }>('read', { body: { args: question, name: 'listEvents' }, token })
    if (!answer.ok) return { problem: answer.refusal.code === 'error_offline_title' ? 'offline' : 'failed' }
    const { data } = answer.data
    if (!Array.isArray(data)) return { problem: 'failed' }
    return { rows: data.map((row: object) => rowOf(JSON.stringify(storedCard(EVENT_CARD, row)))) }
  }
