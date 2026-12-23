import { useStatus } from '@powersync/react'
import type { ReactNode } from 'react'
import { MediaContext } from './access'
import { createSources } from './sources'

type Props = Parameters<typeof createSources>[0] & { children: ReactNode }

/** What the images of the signed-in screens load with. */
export function AccountMedia({ children, ...access }: Props) {
  const online = useStatus().connected
  const sources = createSources(access)
  return <MediaContext value={{ ...sources, attempt: `${online} ${access.token}`, online }}>{children}</MediaContext>
}
