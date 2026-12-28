import type { ComponentProps } from 'react'
import type { useReader } from '../../account/useReader'
import { useNow } from '../../i18n/ago'
import { Markdown } from '../../markdown/Markdown'
import { openMedia } from '../../media/open'
import { useGradeOf } from '../../settings/useGradeOf'
import { notYet } from '../../ui/notYet'
import type { Ascent } from '../ascent'
import { ascentActions } from './actions'
import type { AscentRow } from './AscentRow'

/** What each one waits for (`ui/gaps.ts`). */
const ACTION_GAP = { delete: 'ascent-delete', edit: 'ascent-edit', report: 'report' } as const

/** What a row says and does the same way in every list: only its place, and whether it is open, is the list's. */
export function useAscentRow(reader: ReturnType<typeof useReader>, media: Parameters<typeof openMedia>[1]) {
  const now = useNow()
  const gradeOf = useGradeOf()
  return (ascent: Ascent) =>
    ({
      actions: ascentActions(reader.access, reader.id, ascent),
      ascent,
      gradeOf,
      imperial: reader.imperial,
      now,
      onAction: (action) => notYet(ACTION_GAP[action]),
      onClimber: () => notYet('user-page'),
      onMedia: (file) => openMedia(file, media),
      renderNote: (markdown, preview) => <Markdown markdown={markdown} preview={preview} />,
    }) satisfies Partial<ComponentProps<typeof AscentRow>>
}
