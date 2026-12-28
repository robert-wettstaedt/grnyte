# Previous and next slide and fade

## Why

A step to the previous or next route or topo changes what the page shows. Until now a route's words changed at once and a topo faded in
where the last one was, so nothing said that the content is another one, or which way it lies (#1333). Both platforms' guidelines ask for a
transition that shows how two peers relate.

## What Changes

- The old content fades out and moves up by 30 dp, and the next one follows it from below. For the previous one both go down.
- The bars stay where they are, on the route page and in the topo viewer.
- A route page that was scrolled starts at its top again. The old content fades from where it was seen.
- With reduced motion the two only fade into each other.

Checked before building by hand: the system's push would stack the siblings, so that back walks through them. A pager would swipe sideways,
which in the topo viewer belongs to the zoomed photo, and it would need all siblings read ahead. Expo UI has no container for it. Reanimated's
own entering and exiting presets are fixed when the view is drawn, before the direction of the step is known, so the motion is a custom one on
the spring that the app's rows use.

## What moves

| Change                                | Motion                                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| The old content leaves                | Fades out on a spring of 250 ms and moves 30 dp the way the step goes, on the row spring without a bounce |
| The new content comes                 | Fades in on the same spring, from 30 dp the other way, on the row spring                                  |
| The page goes back to its top         | At once, on the frame on which the old content is moved back to where it was seen                         |
| A photo that both routes are on       | Is there at once in the new content, without a second fade                                                |
| The line of the new route             | Draws itself as before (#1657)                                                                            |
| The position in the bar               | Rolls as before                                                                                           |
| Name, grade and stars in the header   | At once: the system draws the header                                                                      |
| Another step while one runs           | The content that shows leaves from its own place, and the next follows                                    |
| The first content, or a turned window | None                                                                                                      |
| Reduced motion                        | The two fades in place, no travel                                                                         |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-route-page`: what a step to another route shows.
- `topo/native-viewer`: what a step to another topo shows.

## Non-goals

- A swipe between siblings.
- The bar attached to the tab bar (#1338).

## Impact

`apps/native/src/ui/motion/step/`, the sibling bar (`onStep` tells the direction too), the route page and the topo viewer.
