export type Profile = 'done' | 'missing' | 'unknown'

/**
 * What the device knows about the account's profile. Its row opens the app at once, offline too. Without one only a
 * finished sync says that it is missing: before that, an account that has a profile would see the profile step.
 */
export const profileOf = (row: boolean, synced: boolean): Profile => (row ? 'done' : synced ? 'missing' : 'unknown')
