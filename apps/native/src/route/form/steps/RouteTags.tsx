import { sameTags } from '@grnyte/shared/entities/guidebook/route/was'
import { useState } from 'react'
import { useTitleBelow } from '../../../forms/actions/bar'
import { useEntering } from '../../../forms/edit/state/entering'
import { StepBar } from '../../../forms/fields/page/StepBar'
import { TagsPage } from '../../../forms/fields/tags/TagsPage'
import { FormBody } from '../../../forms/FormBody'
import { m } from '../../../paraglide/messages'
import { useRouteForm } from '../RouteContext'

/** The page of the form that the tags are chosen on. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function RouteTags() {
  const { onChange, row, seed, values } = useRouteForm()
  const [picked, setTags] = useState<readonly string[]>()
  useEntering('tags', true)
  const title = m.routes_form_tagsLabel()
  const below = useTitleBelow(title, true)
  if (row == null || values == null) return null
  // With those it opened with: one that the region no longer offers can be put back.
  const offered = [...row.regionTags, ...seed.tags]
  const tags = picked ?? values.tags
  return (
    <>
      <StepBar
        changed={!sameTags(tags, values.tags)}
        onClear={tags.length === 0 ? null : () => setTags([])}
        onDone={() => onChange({ tags: [...tags] })}
        title={title}
      />
      <FormBody busy={false} subtitle={m.routes_form_tagsHint()} title={below}>
        <TagsPage
          onChange={(change) => setTags((current) => change(current ?? values.tags))}
          tags={offered}
          value={tags}
        />
      </FormBody>
    </>
  )
}
