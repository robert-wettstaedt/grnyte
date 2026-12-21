import { bboxTileUrl, fillBbox, layerTemplate } from '#map/layers/tileUrl'
import { describe, expect, it } from 'vitest'

describe('layerTemplate', () => {
  it('percent-encodes the braces a pasted JSON parameter carries, which ArcGIS refuses raw, and keeps the box', () => {
    // Browsers send `{` and `}` in a query as they are, and the server answers 400.
    expect(
      layerTemplate({
        type: 'template',
        url: 'https://x.test/exportImage?bbox={bbox-epsg-3857}&rule={"f":"Hillshade"}',
      }),
    ).toBe('https://x.test/exportImage?bbox={bbox-epsg-3857}&rule=%7B%22f%22:%22Hillshade%22%7D')
  })

  it('leaves an address someone already encoded as it is', () => {
    const url = 'https://x.test/export?bbox={bbox-epsg-3857}&rule=%7B%22f%22%7D'
    expect(layerTemplate({ type: 'template', url })).toBe(url)
  })

  // Recorded from OpenLayers' TileWMS, with its box replaced by the placeholder.
  it('asks a WMS for a 256 px tile, with defaults under the stored parameters', () => {
    expect(
      layerTemplate({
        params: { FORMAT: 'image/jpeg', LAYERS: 'dop, relief' },
        type: 'wms',
        url: 'https://x.test/wms',
      }),
    ).toBe(
      'https://x.test/wms?REQUEST=GetMap&SERVICE=WMS&VERSION=1.3.0&FORMAT=image%2Fjpeg&STYLES=&TRANSPARENT=TRUE' +
        '&LAYERS=dop%2C%20relief&WIDTH=256&HEIGHT=256&CRS=EPSG%3A3857&BBOX={bbox-epsg-3857}',
    )
  })

  it('names the projection SRS below version 1.3', () => {
    const template = layerTemplate({ params: { VERSION: '1.1.1' }, type: 'wms', url: 'https://x.test/wms' })
    expect(template).toContain('&SRS=EPSG%3A3857')
    expect(template).not.toContain('CRS=')
  })

  it('does not let a stored box or size win over the tile', () => {
    const template = layerTemplate({
      params: { BBOX: '1,2,3,4', HEIGHT: '900', WIDTH: '900' },
      type: 'wms',
      url: 'https://x.test/wms',
    })
    expect(template).toContain('BBOX={bbox-epsg-3857}&HEIGHT=256&WIDTH=256')
  })

  it('works without stored parameters and appends to a query the endpoint already has', () => {
    expect(layerTemplate({ params: null, type: 'wms', url: 'https://x.test/wms?map=a' })).toMatch(
      /^https:\/\/x\.test\/wms\?map=a&REQUEST=GetMap&/,
    )
    expect(layerTemplate({ type: 'wms', url: 'https://x.test/wms?' })).toMatch(/^https:\/\/x\.test\/wms\?REQUEST=/)
  })

  it.each([
    ['https://{a-c}.x.test/wms', 'https://a.x.test/wms?'],
    ['https://wms{10-12}.x.test/wms', 'https://wms10.x.test/wms?'],
  ])('asks the first host of the range in %s, which no browser can resolve as it is', (url, start) => {
    expect(layerTemplate({ type: 'wms', url }).startsWith(start)).toBe(true)
  })
})

describe('fillBbox', () => {
  it('fills every placeholder, for services that want the extent twice', () => {
    expect(fillBbox('a={bbox-epsg-3857}&b={bbox-epsg-3857}', '1,2,3,4')).toBe('a=1,2,3,4&b=1,2,3,4')
  })
})

describe('bboxTileUrl', () => {
  it("fills in the tile's EPSG:3857 extent, worked by hand for the north-west tile at zoom 1", () => {
    expect(bboxTileUrl('https://x.test/export?bbox={bbox-epsg-3857}', 1, 0, 0)).toBe(
      'https://x.test/export?bbox=-20037508.342789244,0,0,20037508.342789244',
    )
  })

  it('moves east with the column and south with the row, worked by hand for the south-east tile at zoom 1', () => {
    expect(bboxTileUrl('{bbox-epsg-3857}', 1, 1, 1)).toBe('0,-20037508.342789244,20037508.342789244,0')
  })
})
