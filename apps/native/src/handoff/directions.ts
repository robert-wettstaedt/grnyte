/** Opens directions to a spot: Apple Maps on iOS, and on Android a `geo:` address any installed map app answers. */
export const directionsUrl = (platform: string, { lat, long }: { lat: number; long: number }) =>
  platform === 'ios' ? `https://maps.apple.com/?daddr=${lat},${long}&dirflg=d` : `geo:0,0?q=${lat},${long}`
