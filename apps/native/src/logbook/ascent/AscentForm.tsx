import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync } from '@powersync/react'
import { randomUUID } from 'expo-crypto'
import { useState } from 'react'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { FormScreen } from '../../forms/FormScreen'
import { useGrading } from '../../markdown/names/useGrading'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { AscentFields } from './AscentFields'
import type { AscentRoute } from './ascentRoute'
import { logAscent, type AscentValues } from './logAscent'

/** Logs a new ascent of the route. */
export function AscentForm({ route }: { route: AscentRoute }) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { grades, scale } = useGrading()
  const [today] = useState(() => localIsoDay(new Date()))
  const [first] = useState<AscentValues>({ date: today, notes: '' })
  const [values, setValues] = useState(first)
  const changed = Object.entries(values).some(([name, value]) => value !== first[name as keyof AscentValues])
  // One per form, so that saving again never makes a second ascent.
  const [uuid] = useState(randomUUID)
  const { busy, cancel, refusal, submit } = useQueuedSave(changed, async (form) => {
    const { date, type } = values
    if (date == null || type == null) return
    return logAscent(db, { account, routeId: route.id, uuid, values: { ...values, date, type } }, form)
  })
  const name = route.name || m.common_unnamed()
  return (
    <FormScreen
      action={{
        busy,
        incomplete: values.date == null || values.type == null,
        label: m.routes_log(),
        onPress: submit,
        saves: true,
      }}
      onCancel={cancel}
      refusal={refusal}
      subtitle={route.gradeFk == null ? name : `${name} · ${gradeLabel(grades, scale, route.gradeFk)}`}
      title={m.routes_logAscent()}
    >
      <AscentFields
        grades={grades}
        onChange={(change) => setValues((current) => ({ ...current, ...change }))}
        scale={scale}
        today={today}
        values={values}
      />
    </FormScreen>
  )
}
