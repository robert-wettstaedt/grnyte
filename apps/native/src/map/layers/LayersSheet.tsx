import { FieldGroup } from '@expo/ui'
import { Fragment } from 'react'
import { m } from '../../paraglide/messages'
import { toggleRow } from '../explore/filter/rows/toggleRow'
import { SheetForm } from '../sheet/SheetForm'
import type { LayerEntry } from './entries'

interface Props {
  entries: LayerEntry[]
  hidden: ReadonlySet<string>
  onToggle: (key: string) => void
}

/** Every layer of the map with its switch, those that draw where the map is apart from the others. */
export function LayersSheet({ entries, hidden, onToggle }: Props) {
  const sections = [
    { entries: entries.filter(({ inView }) => inView), title: m.map_layersInView() },
    { entries: entries.filter(({ inView }) => !inView), title: m.map_layersOutOfView() },
  ].filter((section) => section.entries.length > 0)

  return (
    <SheetForm>
      {sections.map((section) => (
        <FieldGroup.Section key={section.title} title={sections.length > 1 ? section.title : undefined}>
          {section.entries.map((entry) => (
            <Fragment key={entry.key}>
              {toggleRow({
                atOnce: true,
                label: entry.label,
                onChange: () => onToggle(entry.key),
                testID: `layer-${entry.kind}`,
                value: !hidden.has(entry.key),
              })}
            </Fragment>
          ))}
        </FieldGroup.Section>
      ))}
    </SheetForm>
  )
}
