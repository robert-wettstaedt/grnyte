import { m } from '../../../paraglide/messages'
import { LinkCard } from '../../../ui/kind/LinkCard'
import { SectionHeading } from '../../section/SectionHeading'
import type { Reference } from './references'

interface Props {
  onOpen: (reference: Reference) => void
  references: readonly Reference[]
}

/** The places whose description mentions a route or an area, a row each. */
export function ReferencedBy({ onOpen, references }: Props) {
  return (
    <>
      <SectionHeading title={m.reference_referencedBy()} />
      <LinkCard
        links={references.map((reference) => {
          const { id, kind, name, topo, within } = reference
          return { key: `${kind}-${id}`, kind, name, onPress: () => onOpen(reference), topo, within }
        })}
      />
    </>
  )
}
