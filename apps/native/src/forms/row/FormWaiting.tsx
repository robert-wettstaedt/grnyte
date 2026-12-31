import type { ReactNode } from 'react'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { useDelayedTrue } from '../../loading/waiting/useDelayedTrue'
import { WaitingIndicator } from '../../loading/waiting/WaitingIndicator'
import { FormScreen } from '../FormScreen'

/** The real form while its row is read: fields disabled and dimmed, a progress indicator after 500 ms. */
export function FormWaiting({
  children,
  onCancel,
  title,
}: {
  children?: ReactNode
  onCancel: () => void
  title: string
}) {
  const indicator = useDelayedTrue(true, 500)
  const slow = useDelayedTrue(true, 10_000)
  return (
    <LoadingScreen shown={indicator}>
      <FormScreen
        indicator={<WaitingIndicator slow={slow} visible={indicator} />}
        onCancel={onCancel}
        title={title}
        waiting
      >
        {children}
      </FormScreen>
    </LoadingScreen>
  )
}
