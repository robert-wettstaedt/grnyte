import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { CRAG, CRAG_CENTRE, WIDE } from './fixture'
import { MarkerMap } from './MarkerMap'
import type { Place } from './places/places'

/** Zoom as the shared rules count it; MapLibre's is one less. */
function Crag({ at, open, places = CRAG, zoom }: { at?: string; open?: string; places?: Place[]; zoom: number }) {
  const [selected, setSelected] = useState<Place | undefined>(places.find(({ key }) => key === open))
  return (
    <MarkerMap
      at={{ center: places.find(({ key }) => key === at)?.at ?? CRAG_CENTRE, zoom: zoom - 1 }}
      // A sheet over the lower third.
      bottom={280}
      covered={[60, 0, 280, 0]}
      location={{
        access: { approximate: false, asked: false, granted: false },
        locate: () => Promise.resolve(false),
        looking: false,
        shown: false,
      }}
      onCredits={() => undefined}
      onLayers={() => undefined}
      onSelect={setSelected}
      places={places}
      selected={selected}
    />
  )
}

const meta = { component: Crag } satisfies Meta<typeof Crag>
export default meta
type Story = StoryObj<typeof meta>

/** The area's donut and outline, its sectors as faint outlines. Follows the phone's appearance. */
export const AreaZoom: Story = { args: { zoom: 10 } }
/** Sector donuts, blocks as faint dots. */
export const SectorZoom: Story = { args: { zoom: 12 } }
/** One level before blocks: every sector's name shows, each on the side with the most room. */
export const SectorNames: Story = { args: { zoom: 13.2 } }
/** Names below their markers, hung from the outlines that would run through them, also between two whole zooms. */
export const WideSectors: Story = { args: { places: WIDE, zoom: 12.6 } }
/** Blocks with counts, "?" and "0", a dense sector as dots, parking. */
export const BlockZoom: Story = { args: { zoom: 14.2 } }
/** Names of blocks with room for them. */
export const BlockNames: Story = { args: { zoom: 16 } }
export const DenseSector: Story = { args: { at: 'area-3', zoom: 18 } }
export const SelectedBlock: Story = { args: { open: 'block-2', zoom: 16 } }
export const SelectedDot: Story = { args: { open: 'block-14', zoom: 15 } }
export const SelectedParking: Story = { args: { open: 'parking-1', zoom: 15 } }
export const SelectedSector: Story = { args: { open: 'area-2', zoom: 15 } }
export const SelectedArea: Story = { args: { open: 'area-1', zoom: 12 } }
