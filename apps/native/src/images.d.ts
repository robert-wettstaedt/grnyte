// Metro turns an image import into its asset number.
declare module '*.png' {
  const source: number
  export default source
}
