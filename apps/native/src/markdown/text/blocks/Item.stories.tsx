import type { Meta, StoryObj } from '@storybook/react-native'
import { Text } from 'react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { Item } from './Item'

const meta = { component: Item, decorators: onPage } satisfies Meta<typeof Item>
export default meta

const draws = (props: { checked?: boolean; marker?: string }): StoryObj => ({
  render: function Render() {
    const look = useMarkdownLook()
    return (
      <Item {...props} look={look} words="An entry">
        <Text style={look.text}>An entry</Text>
      </Item>
    )
  },
})

export const Bullet = draws({})
export const Numbered = draws({ marker: '12.' })
export const Done = draws({ checked: true })
export const ToDo = draws({ checked: false })
