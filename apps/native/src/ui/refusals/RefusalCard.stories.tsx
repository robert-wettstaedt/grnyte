import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { RefusalCard } from './RefusalCard'

const refusal = { args: '{}', id: 'w1', message: '{"message":"error_server_title"}', name: 'favorites.set' }
const route = { kind: 'route', name: 'Midnight Lightning', page: 'routes:1' } as const

const meta = {
  args: { onDiscard: () => {}, onDismiss: () => {}, refusal },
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
const ascent = { ...refusal, message: 'The notes are too long.', name: 'ascents.create' }
const NEW = '/routes/1/ascents/add'
export const NewAscent: Story = {
  args: {
    onOpen: () => {},
    refusal: { ...ascent, dependents: 0, href: NEW, subject: { ...route, what: 'ascent' }, text: 'Second go' },
  },
}
export const NewAscentWithDependents: Story = {
  args: {
    onOpen: () => {},
    refusal: { ...ascent, dependents: 1, href: NEW, subject: { ...route, what: 'ascent' }, text: 'Second go' },
  },
}
export const EditOfAnAscent: Story = {
  args: {
    onOpen: () => {},
    refusal: {
      ...ascent,
      href: '/ascents/9/edit',
      name: 'ascents.update',
      subject: { kind: 'ascent', name: 'Midnight Lightning', page: 'ascents:9', what: 'edit' },
      text: 'Second go',
      writes: ['{}'],
    },
  },
}
export const EditOfARoute: Story = {
  args: {
    onOpen: () => {},
    refusal: {
      ...refusal,
      href: '/routes/1/edit',
      message: 'A route with this name exists already.',
      name: 'routes.update',
      subject: { ...route, what: 'edit' },
      text: 'Midnight Lightning',
      writes: ['{}'],
    },
  },
}
export const NewAscentOfAGoneRoute: Story = { args: { refusal: { ...ascent, dependents: 0, text: 'Second go' } } }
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
