import type { Meta, StoryObj } from '@storybook/react-native'
import type { ReactNode } from 'react'
import { Button, View } from 'react-native'
import { RefusalCard } from '../refusals/RefusalCard'
import { notifyUndo, toaster } from './toaster'
import { ToastHost } from './ToastHost'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function Buttons({ children }: { children?: ReactNode }) {
  return (
    <View style={{ gap: 8, padding: 24 }}>
      <Button onPress={() => toaster.create({ title: 'Saved', type: 'success' })} title="Success" />
      <Button onPress={() => toaster.create({ title: 'Not saved', type: 'error' })} title="Failure" />
      <Button onPress={() => notifyUndo({ message: 'Route deleted', onUndo: () => wait(1500) })} title="Undo" />
      <Button
        onPress={() => notifyUndo({ message: 'Route moved', onUndo: () => Promise.reject(new Error('refused')) })}
        title="Undo that fails"
      />
      <ToastHost>{children}</ToastHost>
    </View>
  )
}

const meta = { component: Buttons } satisfies Meta<typeof Buttons>
export default meta

export const Default: StoryObj<typeof meta> = {}
export const BelowARefusal: StoryObj<typeof meta> = {
  args: {
    children: (
      <RefusalCard
        onDiscard={() => {}}
        onDismiss={() => {}}
        onShare={() => {}}
        refusal={{ args: '{}', id: 'w1', message: '{"message":"error_server_title"}', name: 'favorites.set' }}
      />
    ),
  },
}
