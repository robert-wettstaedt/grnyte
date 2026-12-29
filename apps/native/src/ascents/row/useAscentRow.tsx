import { usePowerSync } from '@powersync/react'
import { router } from 'expo-router'
import type { ComponentProps } from 'react'
import type { useReader } from '../../account/useReader'
import { useNow } from '../../i18n/ago'
import { Markdown } from '../../markdown/Markdown'
import { openMedia } from '../../media/open'
import { useGradeOf } from '../../settings/useGradeOf'
import { useSignedIn } from '../../sync/collections'
import { notYet } from '../../ui/notYet'
import type { Ascent } from '../ascent'
import { ascentActions } from './actions'
import type { AscentRow } from './AscentRow'
import { askDelete } from './askDelete'

/** What a row of `route`'s ascents says and does the same way in every list: only its place, and whether it is open, is the list's. */
export function useAscentRow(
  reader: ReturnType<typeof useReader>,
  media: Parameters<typeof openMedia>[1],
  route: string | undefined,
) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const now = useNow()
  const gradeOf = useGradeOf()
  return (ascent: Ascent) =>
    ({
      actions: ascentActions(reader.access, reader.id, ascent),
      ascent,
      gradeOf,
      imperial: reader.imperial,
      now,
      onAction: (action) => {
        if (action === 'delete') void askDelete(db, { account, ascent, own: ascent.createdBy === reader.id, route })
        // `navigate`: two quick taps open one form.
        else if (action === 'edit') router.navigate(`/ascents/${ascent.uuid}/edit`)
        else notYet('report')
      },
      onClimber: () => notYet('user-page'),
      onMedia: (file) => openMedia(file, media),
      renderNote: (markdown, preview) => <Markdown markdown={markdown} preview={preview} />,
    }) satisfies Partial<ComponentProps<typeof AscentRow>>
}
