import type { Meta, StoryObj } from '@storybook/react-native'
import { useRef, useState } from 'react'
import { Button, View, type HostInstance } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import type { ConfirmAnswer, ConfirmRequest } from './buttons'
import { confirm, notify } from './confirm'
import { ConfirmHost } from './ConfirmHost'

function Buttons() {
  const [answers, setAnswers] = useState<string[]>([])
  const top = useRef<HostInstance>(null)
  const bottom = useRef<HostInstance>(null)
  const note = (answer: ConfirmAnswer) => setAnswers((held) => [...held, String(answer)])
  const ask = (request: ConfirmRequest) => void confirm(request).then(note)
  const choice = (anchor: typeof top) =>
    ask({
      action: 'Delete everything',
      destructive: true,
      message: 'Its ascents go with it.',
      second: { anchor, destructive: true, label: 'Delete only the route' },
      title: 'Delete route?',
    })
  const leave = () => ask({ action: 'Discard', destructive: true, sheet: true, title: 'Discard changes?' })
  const tell = () => void notify({ action: 'OK', title: 'No connection. Please try again.' })
  return (
    <View style={{ flex: 1, gap: 8, justifyContent: 'space-between', padding: 24 }}>
      <View collapsable={false} ref={top} style={{ alignSelf: 'flex-end' }}>
        <Button onPress={() => choice(top)} title="Choice at the top" />
      </View>
      <View style={{ gap: 8 }}>
        <Button
          onPress={() =>
            ask({ action: 'Delete', destructive: true, message: 'Its ascents go with it.', title: 'Delete route?' })
          }
          title="Destructive"
        />
        <Button onPress={() => ask({ action: 'Publish', title: 'Publish the topo?' })} title="Plain" />
        <Button onPress={leave} title="Leave a form" />
        <Button onPress={tell} title="Notice" />
        <Button
          onPress={() => {
            leave()
            setTimeout(tell, 1500)
          }}
          title="Notice over a question"
        />
        <ThemedText testID="answers">{`Answers: ${answers.join(', ')}`}</ThemedText>
      </View>
      <View collapsable={false} ref={bottom} style={{ alignSelf: 'flex-start' }}>
        <Button onPress={() => choice(bottom)} title="Choice at the bottom" />
      </View>
      <ConfirmHost />
    </View>
  )
}

const meta = { component: Buttons } satisfies Meta<typeof Buttons>
export default meta

export const Default: StoryObj<typeof meta> = {}
