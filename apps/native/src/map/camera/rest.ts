/** Longer than a move of the camera takes, and than MapLibre leaves between two reports of one. */
export const REST_MS = 500

/** Tells that a map stands still when no report says so: MapLibre keeps quiet about a move that a finger stopped. */
export function createRest(onRest: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    ended() {
      clearTimeout(timer)
      timer = undefined
    },
    isMoving: () => timer != null,
    moved() {
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        onRest()
      }, REST_MS)
    },
  }
}
