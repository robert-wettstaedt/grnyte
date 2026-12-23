/** Where Apple's scrolling would carry something let go at 1 dp per ms. */
const CARRY_MS = 499
const RUBBER = 0.55
/** A finger that has not moved for this long lets go at rest. */
const REST_MS = 100

/** How far something `height` high moves for a finger that moved `distance` down: up, it resists more and more. */
export const pulled = (distance: number, height: number) =>
  distance >= 0 ? distance : (distance * height * RUBBER) / (height - RUBBER * distance)

/** React Native keeps the speed of the last move, however long ago it was. */
export const speedAtRelease = (speed: number, sinceMove: number) => (sinceMove > REST_MS ? 0 : speed)

/** Whether it leaves when let go there, at `speed` in dp per ms: it would come to rest past half its height. */
export const swipedAway = (distance: number, speed: number, height: number) => distance + speed * CARRY_MS > height / 2
