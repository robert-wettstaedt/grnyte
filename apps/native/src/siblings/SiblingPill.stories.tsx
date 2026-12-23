import de from '@grnyte/shared/messages/de'
import en from '@grnyte/shared/messages/en'
import { toSheetNav } from '@grnyte/shared/navigation/siblings'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { Button, ScrollView, useWindowDimensions, View } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { useTheme } from '../theme/useTheme'
import { SiblingPill } from './SiblingPill'

const blocks = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i + 1, name: `Block ${i + 1}` }))
const nav = toSheetNav(blocks(12), 3, () => '/')
const action = { label: en.routes_log, onPress: () => undefined }

type Pill = ComponentProps<typeof SiblingPill>

/** The bar over rows, half of them as dark as a photo and taller than the bar together. `turn` changes it on a tap. */
function Page({ turn, ...pill }: Pill & { turn?: Pill & { title: string } }) {
  const { background } = useTheme()
  const [turned, setTurned] = useState(false)
  const height = Math.min(420, useWindowDimensions().height - 140)
  return (
    <>
      {turn && <Button onPress={() => setTurned(!turned)} title={turn.title} />}
      <View style={{ backgroundColor: background, height, overflow: 'hidden' }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 96 }}>
          {blocks(20).map(({ id, name }) => (
            <ThemedText
              key={id}
              style={{ backgroundColor: id % 10 > 4 ? '#5b6b4a' : undefined, fontSize: 17, padding: 16 }}
            >
              {name}
            </ThemedText>
          ))}
        </ScrollView>
        <SiblingPill {...pill} {...(turned && turn)} />
      </View>
    </>
  )
}

const meta = { args: { action, nav }, component: Page } satisfies Meta<typeof Page>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithoutAction: Story = { args: { action: undefined } }
export const WithoutSiblings: Story = { args: { nav: null } }
export const LongTexts: Story = {
  args: { action: { ...action, label: de.common_add }, nav: toSheetNav(blocks(188), 124, () => '/') },
}
/** Longer than any label in use: it is cut off, and the button stays in the row. */
export const LabelTooLong: Story = {
  args: { action: { ...action, label: de.routes_logAscent }, nav: toSheetNav(blocks(188), 124, () => '/') },
}
export const Hidden: Story = { args: { turn: { hidden: true, title: 'Smallest height' } } }
export const SiblingsArrive: Story = { args: { nav: null, turn: { nav, title: 'Siblings answered' } } }
export const SiblingsArriveWithoutAction: Story = {
  args: { action: undefined, nav: null, turn: { nav, title: 'Siblings answered' } },
}
