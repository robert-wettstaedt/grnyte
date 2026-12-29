import type { Meta, StoryObj } from '@storybook/react-native'
import { CopyAction } from './CopyAction'

const meta = { args: { text: 'Second go' }, component: CopyAction } satisfies Meta<typeof CopyAction>
export default meta

export const Default: StoryObj<typeof meta> = {}
