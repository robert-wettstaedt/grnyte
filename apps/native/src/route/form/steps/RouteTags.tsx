import { sameTags } from '@grnyte/shared/entities/guidebook/route/was'
import { useState } from 'react'
import { StepBar } from '../../../forms/fields/page/StepBar'
import { TagsPage } from '../../../forms/fields/tags/TagsPage'
import { FormBody } from '../../../forms/FormBody'
import { m } from '../../../paraglide/messages'
import { useRouteForm } from '../RouteContext'

/** The page of the form that the tags are chosen on. */
export function RouteTags() {
  const { onChange, row, values } = useRouteForm()
  // With those it opened with: one that the region no longer offers can be put back.
  const offered = row == null ? [] : [...row.regionTags, ...row.values.tags]
  const [tags, setTags] = useState<readonly string[]>(values.tags)
  return (
    <>
      <StepBar
        changed={!sameTags(tags, values.tags)}
        onDone={() => onChange({ tags: [...tags] })}
        title={m.routes_form_tagsLabel()}
      />
      <FormBody busy={false} subtitle={m.routes_form_tagsHint()}>
        <TagsPage onChange={setTags} tags={offered} value={tags} />
      </FormBody>
    </>
  )
}
