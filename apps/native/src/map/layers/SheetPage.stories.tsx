import type { Meta, StoryObj } from '@storybook/react-native'
import { Text } from 'react-native'
import { SheetPage } from './SheetPage'

const meta = {
  args: { children: <Text>Content</Text>, onClose: () => undefined, title: 'Layers' },
  component: SheetPage,
} satisfies Meta<typeof SheetPage>
export default meta

export const Default: StoryObj<typeof meta> = {}
