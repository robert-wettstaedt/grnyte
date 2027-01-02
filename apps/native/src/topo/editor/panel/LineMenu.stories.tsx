import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { lineActions } from './lineActions'
import { LineMenu } from './LineMenu'

const meta = { args: { actions: lineActions(nothing, nothing) }, component: LineMenu } satisfies Meta<typeof LineMenu>
export default meta

type Story = StoryObj<typeof meta>

export const Editor: Story = {}
/** Someone who may not edit the route. */
export const LineOnly: Story = { args: { actions: lineActions(nothing, undefined) } }
