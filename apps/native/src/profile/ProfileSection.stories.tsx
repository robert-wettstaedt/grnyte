import type { Meta, StoryObj } from '@storybook/react-native'
import { ActionButton } from '../auth/ui/ActionButton'
import { ProfileSection } from './ProfileSection'

const meta = { args: { title: 'Recent sessions' }, component: ProfileSection } satisfies Meta<typeof ProfileSection>
export default meta
type Story = StoryObj<typeof meta>

const control = <ActionButton inline label="Recent" onPress={() => undefined} small testID="control" />

export const Section: Story = {}
export const WithControl: Story = { args: { children: control } }
/** On a narrow phone it wraps, and the control stays whole. */
export const LongTitle: Story = { args: { children: control, title: 'Abgeschlossene Projekte' } }
