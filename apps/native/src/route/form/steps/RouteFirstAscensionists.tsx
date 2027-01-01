import { sameFirstAscensionists } from '@grnyte/shared/entities/guidebook/route/was'
import { useState } from 'react'
import { useTitleBelow } from '../../../forms/actions/bar'
import { useEntering } from '../../../forms/edit/state/entering'
import { FirstAscensionistsPage } from '../../../forms/fields/firstAscensionists/FirstAscensionistsPage'
import type { FirstAscensionist } from '../../../forms/fields/firstAscensionists/rows'
import { StepBar } from '../../../forms/fields/page/StepBar'
import { FormBody } from '../../../forms/FormBody'
import { m } from '../../../paraglide/messages'
import { usePeople } from '../device/usePeople'
import { useRouteForm } from '../RouteContext'

/** The page of the form that the first ascensionists are chosen on. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function RouteFirstAscensionists() {
  const { onChange, row, values } = useRouteForm()
  const [picked, setPeople] = useState<readonly FirstAscensionist[]>()
  useEntering('firstAscensionists', true)
  const [search, setSearch] = useState('')
  const title = m.routes_form_faLabel()
  const below = useTitleBelow(title, true)
  const known = usePeople(row?.regionFk)
  if (values == null) return null
  const people: readonly FirstAscensionist[] = picked ?? values.firstAscensionists
  return (
    <>
      <StepBar
        changed={!sameFirstAscensionists(people, values.firstAscensionists)}
        // The title is the first ascent's, which has a year too.
        cleared={m.routes_form_faClimbersLabel()}
        onClear={people.length === 0 ? null : () => setPeople([])}
        onDone={() =>
          onChange({ firstAscensionists: people.map(({ name, userFk }) => ({ name, userFk: userFk ?? null })) })
        }
        title={title}
      />
      {/* Not during a search: what is found then starts at the top. */}
      <FormBody busy={false} subtitle={search === '' ? m.routes_form_faHint() : undefined} title={below}>
        <FirstAscensionistsPage
          {...known}
          onChange={(change) => setPeople((current) => change(current ?? values.firstAscensionists))}
          onSearch={setSearch}
          search={search}
          value={people}
        />
      </FormBody>
    </>
  )
}
