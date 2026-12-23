import type { Meta, StoryObj } from '@storybook/react-native'
import { useRef } from 'react'
import { Button, View, type HostInstance } from 'react-native'
import { confirm } from '../confirm/confirm'
import { notifyUndo, toaster } from './toaster'
import { ToastHost } from './ToastHost'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Each kind from a button, and the confirm step, which has no component of its own. */
function Buttons() {
  const choice = useRef<HostInstance>(null)
  return (
    <View style={{ gap: 8, padding: 24 }}>
      <Button onPress={() => toaster.create({ title: 'Saved', type: 'success' })} title="Success" />
      <Button onPress={() => toaster.create({ title: 'Not saved', type: 'error' })} title="Failure" />
      <Button onPress={() => notifyUndo({ message: 'Route deleted', onUndo: () => wait(1500) })} title="Undo" />
      <Button
        onPress={() => notifyUndo({ message: 'Route moved', onUndo: () => Promise.reject(new Error('refused')) })}
        title="Undo that fails"
      />
      <Button
        onPress={() =>
          void confirm({
            action: 'Delete',
            destructive: true,
            message: 'Its ascents go with it.',
            title: 'Delete route?',
          }).then((answer) => toaster.create({ title: `Answered: ${answer}`, type: 'info' }))
        }
        title="Confirm"
      />
      <View collapsable={false} ref={choice}>
        <Button
          onPress={() =>
            void confirm({
              action: 'Delete everything',
              destructive: true,
              second: { anchor: choice, destructive: true, label: 'Delete only the route' },
              title: 'Delete route?',
            }).then((answer) => toaster.create({ title: `Answered: ${answer}`, type: 'info' }))
          }
          title="Confirm with a choice"
        />
      </View>
      <ToastHost />
    </View>
  )
}

const meta = { component: Buttons } satisfies Meta<typeof Buttons>
export default meta

export const Default: StoryObj<typeof meta> = {}
