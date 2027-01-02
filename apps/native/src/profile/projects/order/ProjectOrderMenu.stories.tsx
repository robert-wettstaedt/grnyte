import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { ProfileSection } from '../../ProfileSection'
import type { ProjectOrder } from './order'
import { ProjectOrderMenu } from './ProjectOrderMenu'

const meta = {
  args: { onChange: () => undefined, testID: 'order', value: 'recent' },
  component: ProjectOrderMenu,
} satisfies Meta<typeof ProjectOrderMenu>
export default meta
type Story = StoryObj<typeof meta>

/** At the end of its title. A choice shows in the button. */
function Titled({ title, value: first }: { title: string; value: ProjectOrder }) {
  const [value, setValue] = useState(first)
  return (
    <ProfileSection title={title}>
      <ProjectOrderMenu onChange={setValue} testID="order" value={value} />
    </ProfileSection>
  )
}

export const Recent: Story = { render: ({ value }) => <Titled title="Open projects" value={value} /> }
export const Sessions: Story = {
  args: { value: 'sessions' },
  render: ({ value }) => <Titled title="Open projects" value={value} />,
}
/** On a narrow phone the title wraps, and the control stays whole. */
export const LongTitle: Story = { render: ({ value }) => <Titled title="Abgeschlossene Projekte" value={value} /> }
