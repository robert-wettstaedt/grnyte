## Drawing a path on a map (January 2027, #1999)

- Neither Apple's [Maps](https://developer.apple.com/design/human-interface-guidelines/maps) nor Material's
  [Gestures](https://m3.material.io/foundations/interaction/gestures) says how points are added. Both systems ask that
  a gesture is never the only way to an action ([Apple, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures),
  [Android, Accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility),
  [WCAG2Mobile 2.5.1](https://www.w3.org/TR/wcag2mobile-22/)).
- Maps often cause touch errors, more so while walking:
  [NN/g, Touch targets](https://www.nngroup.com/articles/touch-target-size/). Undo has to be easy to find:
  [NN/g, User control and freedom](https://www.nngroup.com/articles/user-control-and-freedom/).
- The map moves under a fixed mark and "Add point" adds it, with the distance at the bottom, Undo for the last point and
  Clear in a menu: [Google Maps, measure distance](https://support.google.com/maps/answer/1628031), read in its help.
- A tap adds the next point, with an undo arrow: Gaia GPS and
  [Strava's route builder](https://support.strava.com/hc/en-us/articles/216918387) on the web, read in their help.
- Not found: AllTrails' and Komoot's help pages refused the request, and no app was tried on a device.
