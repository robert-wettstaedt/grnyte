import type { Meta, StoryObj } from '@storybook/react-native'
import { BlockMap } from '../../../../feed/place/map/BlockMap'
import { FieldGroup } from '../../../../forms/fields/group/FieldGroup'
import { FormBody } from '../../../../forms/FormBody'
import { withMedia } from '../../../../media/stories.fixture'
import { LocationPicture } from './LocationPicture'

const meta = {
  args: {
    children: <BlockMap at={{ estimated: false, lat: 47.9959, long: 7.8522 }} />,
    label: 'Location set',
  },
  component: LocationPicture,
  decorators: [withMedia],
  render: (args) => (
    <FormBody busy={false}>
      <FieldGroup>
        <LocationPicture {...args} />
      </FieldGroup>
    </FormBody>
  ),
} satisfies Meta<typeof LocationPicture>

export default meta
type Story = StoryObj<typeof meta>

export const InAForm: Story = {}
