/** How far the effect of a link reaches past its words, above and below. A `minHeight` grows by both. */
export const LINK_ABOVE = 3
/** The same on each side. */
const LINK_BESIDE = 6

/** For a link on a line of its own: room for the effect around the words, which stay where they are. */
export const LINK_ROOM = {
  borderRadius: 8,
  marginHorizontal: -LINK_BESIDE,
  marginVertical: -LINK_ABOVE,
  paddingHorizontal: LINK_BESIDE,
  paddingVertical: LINK_ABOVE,
}

/** The `hitSlop` of a link with `LINK_ROOM` whose touch area reaches this far past its words. */
export const linkSlop = (above: number, beside: number) => ({
  bottom: above - LINK_ABOVE,
  left: beside - LINK_BESIDE,
  right: beside - LINK_BESIDE,
  top: above - LINK_ABOVE,
})
