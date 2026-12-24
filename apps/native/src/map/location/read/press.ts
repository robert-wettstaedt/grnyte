/** What the system says about the location permission. */
export interface Permission {
  canAskAgain: boolean
  granted: boolean
}

export type Press = 'ask' | 'follow' | 'off' | 'settings'

/** What a press on the location button does. `on` is the device's own location switch. */
export const pressOf = ({ canAskAgain, granted }: Permission, on: boolean): Press =>
  !on ? 'off' : granted ? 'follow' : canAskAgain ? 'ask' : 'settings'
