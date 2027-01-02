/** Every route at the root but `signed-out`: an unlisted one would be open while nobody is signed in. */
export const SIGNED_IN_ROUTES = [
  '(modals)',
  '(tabs)',
  '+not-found',
  '_sitemap',
  'areas/[id]/parking/edit',
  'blocks/[id]/location',
  'blocks/[id]/topos/[topoId]',
  'blocks/index',
  'index',
  'map-credits',
  'map-filter',
  'map-layers',
  'media/[id]',
  'media/index',
]
