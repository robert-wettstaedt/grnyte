// Worked by hand from the parts' measured heights and the page's gaps: the logo, 14, the name, 14, the tagline,
// centred in the room that ends 16 above the block. Where the page is longer than the window, the logo is at the top.
export const LAYOUTS = {
  /** An Android phone, whose texts are taller: name 45.8, tagline 21.5, block 158.5. */
  android: {
    blockTop: 644.4,
    logoLeft: 130.35,
    logoTop: 237.3,
    name: { height: 45.8, top: 383.3 },
    safeTop: 49.5,
    tagline: { height: 21.5, top: 443.1 },
    window: { height: 850.9, width: 392.7 },
  },
  /** The largest text on the iPhone: name 114.7, tagline 204.7, and the page scrolls. */
  largest: {
    blockTop: 581.4,
    logoLeft: 135,
    logoTop: 86,
    name: { height: 114.7, top: 232 },
    safeTop: 62,
    tagline: { height: 204.7, top: 360.7 },
    window: { height: 874, width: 402 },
  },
  /** An iPhone upright at the default text: name 40.7, tagline 19.3, block 171. */
  phone: {
    blockTop: 645,
    logoLeft: 135,
    logoTop: 247.5,
    name: { height: 40.7, top: 393.5 },
    safeTop: 62,
    tagline: { height: 19.3, top: 448.2 },
    window: { height: 874, width: 402 },
  },
  /** That iPhone on its side: the small logo, the terms line on one line (block 152), and a point to spare. */
  side: {
    blockTop: 205,
    logoLeft: 399,
    logoTop: 24.5,
    name: { height: 40.7, top: 114.5 },
    safeTop: 0,
    tagline: { height: 19.3, top: 169.2 },
    window: { height: 402, width: 874 },
  },
  /** A tablet upright, with the phone's parts in a taller room. Its window and insets (24, 20) are assumed. */
  tablet: {
    blockTop: 984,
    logoLeft: 344,
    logoTop: 398,
    name: { height: 40.7, top: 544 },
    safeTop: 24,
    tagline: { height: 19.3, top: 598.7 },
    window: { height: 1180, width: 820 },
  },
}
