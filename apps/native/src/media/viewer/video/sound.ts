let on = false

/** Whether videos play with sound: off until someone unmutes one, then as last chosen until the app is closed. */
export const soundOn = () => on

export const setSound = (next: boolean) => {
  on = next
}
