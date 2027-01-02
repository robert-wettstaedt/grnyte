import { MERGE_FIELDS, nameBeside } from '@grnyte/shared/entities/guidebook/merge/sides'
import { getReferences, type MarkdownReference } from '@grnyte/shared/markdown/remark-references'
import { Redirect, useRouter } from 'expo-router'
import { useReader } from '../../account/useReader'
import { saidOf } from '../../blocks/form/location/section/both/both'
import { BothMap } from '../../blocks/form/location/section/both/BothMap'
import { LocationPicture } from '../../blocks/form/location/section/LocationPicture'
import { FormScreen } from '../../forms/FormScreen'
import { messageByKey } from '../../i18n/byKey'
import { namesNothing } from '../../markdown/names/references'
import { WithReferences } from '../../markdown/names/WithReferences'
import { m } from '../../paraglide/messages'
import { useGradeOf } from '../../settings/useGradeOf'
import type { Choice } from '../data/save'
import { useMerging } from '../MergeContext'
import { valueOf } from '../parts/valueOf'
import { ValueSection } from '../parts/ValueSection'

/** Which value stays, for each field that both sides fill. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its parts have stories, checked on devices
export function KeepStep() {
  const { choose, chosen, kind, pair, path } = useMerging()
  const router = useRouter()
  const gradeOf = useGradeOf()
  const { imperial } = useReader()
  if (pair == null) return <Redirect href={path} />

  const { source, survivor } = pair
  const names = { source: nameBeside(source, survivor), survivor: nameBeside(survivor, source) }
  const captions = {
    source: m.merges_onSource({ name: names.source }),
    survivor: m.merges_onSurvivor({ name: names.survivor }),
  }
  const both = source.geolocation &&
    survivor.geolocation && {
      mine: survivor.geolocation,
      names: { mine: names.survivor, theirs: names.source },
      side: chosen.geolocationFk === 'source' ? ('theirs' as const) : ('mine' as const),
      theirs: source.geolocation,
    }

  const page = (references: readonly MarkdownReference[] = []) => (
    <FormScreen
      action={{ label: m.merges_next(), onPress: () => router.navigate(`${path}/confirm`) }}
      subtitle={m.merges_fieldsIntro()}
      title={m.merges_keepTitle()}
    >
      {MERGE_FIELDS[kind]
        .filter(({ key }) => key in chosen)
        .map(({ key, label }) => {
          const located = key === 'geolocationFk' && both
          const side = (which: Choice) => ({
            caption: captions[which],
            ...(key === 'geolocationFk' ? {} : valueOf(key, pair[which].fields[key], { gradeOf, references })),
          })
          return (
            <ValueSection
              chosen={chosen[key]}
              key={key}
              label={messageByKey(label)}
              onChoose={(which) => choose(key, which)}
              picture={
                located && (
                  <LocationPicture label={saidOf(located, imperial)}>
                    <BothMap {...located} />
                  </LocationPicture>
                )
              }
              sides={{ source: side('source'), survivor: side('survivor') }}
            />
          )
        })}
    </FormScreen>
  )
  const ids = getReferences(`${String(source.fields.description ?? '')} ${String(survivor.fields.description ?? '')}`)
  return namesNothing(ids) ? page() : <WithReferences ids={ids}>{page}</WithReferences>
}
