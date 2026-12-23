import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { RefusalCard } from './RefusalCard'

const refusal = { args: '{}', id: 'w1', message: '{"message":"error_server_title"}', name: 'favorites.set' }
const route = { kind: 'route', name: 'Midnight Lightning', page: 'routes:1' } as const

const meta = {
  args: { onDiscard: () => {}, onDismiss: () => {}, onShare: () => {}, refusal },
  component: RefusalCard,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof RefusalCard>
export default meta

type Story = StoryObj<typeof meta>

export const UnknownSubject: Story = {}
export const Comment: Story = {
  args: { refusal: { ...refusal, subject: { ...route, what: 'comment' }, text: 'Wet after rain' } },
}
export const CreateWithDependents: Story = {
  args: { refusal: { ...refusal, dependents: 2, subject: { ...route, what: 'ascent' }, text: 'Second go' } },
}
export const EditOfAGoneSubject: Story = { args: { refusal: { ...refusal, writes: ['{}'] } } }
export const LongTexts: Story = {
  args: {
    refusal: {
      ...refusal,
      message: 'A long reason that the server gives in a whole sentence, so that it runs over several lines.',
      subject: { ...route, name: 'The very long route name that does not fit on one line', what: 'edit' },
      text: 'Notes',
      writes: ['{}'],
    },
  },
}
