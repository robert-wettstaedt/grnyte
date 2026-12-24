/**
 * Whether a page's button stays at the bottom, on top of the keyboard. A phone on its side and the larger
 * accessibility text sizes leave no room for it beside the fields: there it scrolls below them.
 */
export const pinsButton = (height: number, fontScale: number) => height >= 500 && fontScale <= 1.5
