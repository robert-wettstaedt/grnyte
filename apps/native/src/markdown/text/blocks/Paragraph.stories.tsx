import type { Meta, StoryObj } from '@storybook/react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { Paragraph } from './Paragraph'

const meta = { component: Paragraph, decorators: onPage } satisfies Meta<typeof Paragraph>
export default meta

export const TextAroundAnImage: StoryObj = {
  render: function Render() {
    return (
      <Paragraph
        look={useMarkdownLook()}
        nodes={[
          { type: 'text', value: 'Before ' },
          { alt: 'a tiny square', type: 'image', url: 'https://reactnative.dev/img/tiny_logo.png' },
          { type: 'text', value: ' after.' },
        ]}
      />
    )
  },
}
