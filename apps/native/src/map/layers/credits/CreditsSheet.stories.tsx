import { CREDIT_CASES } from '@grnyte/shared/map/layers/credit.cases'
import type { Meta, StoryObj } from '@storybook/react-native'
import { CreditsSheet } from './CreditsSheet'

const meta = { args: { credits: [], onClose: () => undefined }, component: CreditsSheet } satisfies Meta<
  typeof CreditsSheet
>
export default meta
type Story = StoryObj<typeof meta>

export const BasemapOnly: Story = {}
export const RegionLayers: Story = {
  args: { credits: ['© <a href="https://example.test/">Survey Office</a>, CC BY 4.0', 'Data: State of Tyrol'] },
}
/** Every credit the parser is tested with, read by the phone's own `URL`. */
export const Cases: Story = { args: { credits: CREDIT_CASES.map(({ html }) => html) } }
