import { sameFirstAscensionists } from '@grnyte/shared/entities/guidebook/route/was'
import { useState } from 'react'
import { FirstAscensionistsPage } from '../../../forms/fields/firstAscensionists/FirstAscensionistsPage'
import type { FirstAscensionist } from '../../../forms/fields/firstAscensionists/rows'
import { StepBar } from '../../../forms/fields/page/StepBar'
import { FormBody } from '../../../forms/FormBody'
import { m } from '../../../paraglide/messages'
import { usePeople } from '../device/usePeople'
import { useRouteForm } from '../RouteContext'

/** The page of the form that the first ascensionists are chosen on. */
export function RouteFirstAscensionists() {
  const { onChange, row, values } = useRouteForm()
  const [people, setPeople] = useState<readonly FirstAscensionist[]>(values.firstAscensionists)
  const [search, setSearch] = useState('')
  return (
    <>
      <StepBar
        changed={!sameFirstAscensionists(people, values.firstAscensionists)}
        onDone={() =>
          onChange({ firstAscensionists: people.map(({ name, userFk }) => ({ name, userFk: userFk ?? null })) })
        }
        title={m.routes_form_faLabel()}
      />
      {/* Not during a search: what is found then starts at the top. */}
      <FormBody busy={false} subtitle={search === '' ? m.routes_form_faHint() : undefined}>
        <FirstAscensionistsPage
          {...usePeople(row?.regionFk)}
          onChange={setPeople}
          onSearch={setSearch}
          search={search}
          value={people}
        />
      </FormBody>
    </>
  )
}
