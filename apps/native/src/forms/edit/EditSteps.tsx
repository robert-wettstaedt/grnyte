import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import type { ReactNode } from 'react'
import { useSignedIn } from '../../sync/collections'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useEditable } from '../row/useEditable'
import { EditContext } from './EditContext'
import { replaced, type Edited, type EditSave } from './edited'
import { useEditForm } from './useEditForm'

type Named = Pick<Edited, 'description' | 'name'>

interface Props<Row extends Named> {
  canEdit: (access: readonly RegionAccess[], row: Row) => boolean
  /** Screens of the form's own beside its first page and its description. */
  children?: ReactNode
  /** The row as it is on the device now, by its number or uuid. */
  query: (key: string) => [sql: string, parameters: unknown[]]
  /** The row the form opens with, for `useFormRow`. */
  read: (db: AbstractPowerSyncDatabase, key: string, online: boolean) => Promise<null | Row | undefined>
  save: (db: AbstractPowerSyncDatabase, edit: EditSave, form: SavingForm) => Promise<Saved>
  /** What the form edits of a row, if that is more than its name and description. */
  valuesOf?: (row: Row) => Edited
}

const nameAndText = ({ description, name }: Named): Edited => ({ description, name })

/** The form that edits a name and a description, such as an area's. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its reads and saves have tests, checked on devices
export function EditSteps<Row extends Named>({
  canEdit,
  children,
  query,
  read,
  save,
  valuesOf = nameAndText,
}: Props<Row>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { row, state } = useEditable(read, id, canEdit)
  const [sql, parameters] = query(id)
  const live = useQuery<Row & { pending: null | number }>(sql, parameters).data[0]
  const form = useEditForm<Edited>({
    live: live && { pending: live.pending, values: valuesOf(live) },
    replaced,
    save: (edit, saving) => save(db, { account, id, ...edit }, saving),
    seed: row == null ? { description: '', name: '' } : valuesOf(row),
  })
  return (
    <EditContext value={{ ...form, state }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>{children}</Stack>
    </EditContext>
  )
}
