import { createCamera as createSharedCamera, type CameraOwner } from '@grnyte/shared/map/camera'

/** The shared camera with a reactive owner. Only the owner: an effect that also re-ran when a move starts
 *  or ends would frame again in the middle of it. */
export function createCamera(fallbackZoom: number) {
  let owner = $state.raw<CameraOwner>({ kind: 'none' })
  const camera = createSharedCamera(fallbackZoom, (next) => (owner = next))

  return Object.defineProperties(camera, {
    isFollowingLocation: { get: () => owner.kind === 'location' },
    owner: { get: () => owner },
  })
}
