import type { MapFocus } from '@grnyte/shared/map/camera'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useEffect, useState } from 'react'
import { CRAG, CRAG_CENTRE } from '../markers/fixture'
import type { Place } from '../markers/places/places'
import { LocationPicker } from './LocationPicker'

const [long, lat] = CRAG_CENTRE

/** `walks`: the location button brings a position three seconds later, which then moves. Without it, access is refused. */
function Crag({ places = CRAG, start, walks = false }: { places?: Place[]; start: MapFocus; walks?: boolean }) {
  const [asked, setAsked] = useState(false)
  const [steps, setSteps] = useState(0)
  useEffect(() => {
    if (!asked) return
    const timer = setInterval(() => setSteps((count) => count + 1), 3000)
    return () => clearInterval(timer)
  }, [asked])
  return (
    <LocationPicker
      location={{
        access: { approximate: false, asked, granted: walks },
        locate: () => {
          setAsked(walks)
          return Promise.resolve(walks)
        },
        looking: true,
        position:
          steps === 0
            ? undefined
            : { accuracy: 15, approximate: false, at: [long + 0.001 + steps * 0.0001, lat + 0.001] },
        shown: true,
      }}
      onCredits={() => undefined}
      onMoved={() => undefined}
      places={places}
      start={start}
    />
  )
}

const meta = { component: Crag } satisfies Meta<typeof Crag>
export default meta
type Story = StoryObj<typeof meta>

export const Saved: Story = { args: { start: { center: [lat + 0.003, long - 0.002], zoom: 17 } } }
export const Unset: Story = { args: { start: { extent: [lat - 0.005, long - 0.008, lat + 0.005, long + 0.008] } } }
export const NoPlaces: Story = { args: { places: [], start: { center: [lat, long], zoom: 15 } } }
export const Walking: Story = { args: { ...Saved.args, walks: true } }
