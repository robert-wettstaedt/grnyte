import VectorLayer from 'ol/layer/Vector'
import OlMap from 'ol/Map'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMarkerLayers, markerKey } from './layers'

const look = { dark: false, primary: '#112233' }

describe('createMarkerLayers', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('draws the outlines again for a selected area or a new theme, not for a selected block', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      },
    )
    const map = new OlMap({})
    const path = new VectorLayer()
    const layers = createMarkerLayers(map, { look, path, properties: {}, visible: true })
    const changed = vi.spyOn(VectorLayer.prototype, 'changed')
    const redrawn = (next: typeof look & { selected?: string }) => {
      changed.mockClear()
      layers.setLook(next)
      return changed.mock.calls.length
    }

    const namesAndMarkers = 3
    expect(redrawn({ ...look, selected: markerKey('block', 1) })).toBe(namesAndMarkers)
    expect(redrawn({ ...look, selected: markerKey('area', 1) })).toBe(namesAndMarkers + 1)
    expect(redrawn({ ...look, selected: markerKey('block', 1) })).toBe(namesAndMarkers + 1)
    expect(redrawn({ ...look, dark: true, selected: markerKey('block', 1) })).toBe(namesAndMarkers + 1)

    layers.dispose()
    expect(map.getLayers().getLength()).toBe(0)
  })
})
