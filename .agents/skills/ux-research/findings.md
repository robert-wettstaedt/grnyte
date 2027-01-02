# Findings

What past research found, by topic. Read only the sections that fit. Each says how an app was checked: **used** on a
device, seen in a **store picture**, or **read** in its help. Apps change: look again when a finding is older than a
year or carries the decision alone. What was decided is in the issue, pull request or file named with the topic.

## Emptying an optional field (December 2026, #1867)

- No platform has a rule for a whole form. Apple and Material describe a clear button only for
  [text](https://developer.apple.com/design/human-interface-guidelines/text-fields)
  [fields](https://m3.material.io/components/text-fields/guidelines).
- A stepper assumes a value. [Apple's page](https://developer.apple.com/design/human-interface-guidelines/steppers)
  names no empty state,
  [Shopify's number field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/number-field)
  allows nothing extra (an "accessory") beside one and always holds a value, and
  [NN/g](https://www.nngroup.com/articles/input-steppers/) advises against steppers for values far apart.
- Most common: "Clear" inside the picker. Read: [Things](https://culturedcode.com/things/support/articles/2803579/),
  [Todoist](https://www.todoist.com/help/todoist/features/schedule-a-date-and-time-for-your-todoist-tasks-q7VobO) ("No
  date", only when there is one), [Notion](https://www.notion.com/help/database-properties),
  [IMDb](https://help.imdb.com/article/imdb/track-movies-tv/how-do-i-change-or-delete-my-rating-on-a-title/GD9UAYG9EUUERMUH)
  ("Remove rating", web).
- Others: a switch per value (Apple Reminders, used), a remove button on the row (Apple Contacts at the start, Google
  Calendar at the end, both used;
  [Bearable](https://bearable.app/support/howto/configure-and-enter-data-into-bearable/), read).
- Hidden ways fail as the only way: most people do not find
  [swipe actions](https://www.nngroup.com/articles/contextual-swipe/), and a
  [radio button's choice cannot be undone by tapping it again](https://www.nngroup.com/articles/radio-buttons-default-selection/).
- Not found: a study that compares these ways, and any app that shows one for a free number such as a temperature.

## Editing one value on a page of its own inside a form (December 2026, PR #1627)

- A button applies, leaving drops. Apple Calendar and Contacts: X and a checkmark. Google Calendar: back arrow and
  "Done". All used. None of them asks before it drops the change. Ours asks on purpose, on every such page:
  `apps/native/.claude/rules/forms.md`.
- A plain list of choices is the exception: back keeps the choice (Apple Contacts, used).

## Feed of mixed entries (December 2026, #1899)

- A shared ground or border holds an entry together
  [better than closeness](https://www.nngroup.com/articles/common-region/), but its page also says that space alone is
  often enough and looks calmer.
- Cards suit [feeds with different kinds of content](https://www.nngroup.com/articles/cards-component/), lists suit
  entries that are all alike. A [Material card](https://m3.material.io/components/cards/guidelines) holds the content
  and actions of one subject. Apple warns against
  [boxes inside boxes](https://developer.apple.com/design/human-interface-guidelines/boxes).
- Store pictures, links not kept: cards in Apple Journal, Google Home's activity, Google Classroom, Untappd and
  Goodreads. Grey bands in Facebook. Thin lines in Threads, Bluesky, Google News and AllTrails' reviews, where entries
  are alike. Google Home gives small events a short row.
- Untappd is closest to an ascent: a person, a thing, a rating, a note, photos, comments.

## Opening a place from the feed, and the way back (December 2026, #1908)

- Strava on Android, used: the map in an activity opens a page in the same tab, a map with a sheet that cannot be closed
  and a back arrow. Back leads to the same entry. Search and filters are only in its Maps tab.
- Apple: [never change tabs for someone](https://developer.apple.com/videos/play/wwdc2022/10001/), and keep the tab bar
  on pages inside a tab. Strava hides it on that page.
- Back leads to [what people see as the page before](https://baymard.com/blog/back-button-expectations), at the same
  place in the list (web research).
- [Sheets](https://www.nngroup.com/articles/bottom-sheet/): a visible way to close, never stacked, for short tasks.
  Details over a map that stays usable are a good use. Apple too allows
  [one sheet at a time](https://developer.apple.com/design/human-interface-guidelines/sheets).

## Controls on a map (December 2026, PR #1472)

- Search at the top with layers and location at the right: [Google Maps](https://apps.apple.com/us/app/id585027354),
  [Strava](https://apps.apple.com/us/app/id426826309), [Komoot](https://apps.apple.com/us/app/id447374873), store
  pictures. Apple Maps has search in its bottom sheet and no tab bar, used.
- None of the four has + and - buttons. [Gaia GPS](https://apps.apple.com/us/app/id1201979492) does, store picture.

## Actions of a place (December 2026, #1760)

- Tiles, icon above the word: Apple Maps, used. [Mountain Project](https://apps.apple.com/us/app/id452308783),
  [Organic Maps](https://apps.apple.com/us/app/id1567437057),
  [Mapy](https://play.google.com/store/apps/details?id=cz.seznam.mapy) and
  [OsmAnd](https://play.google.com/store/apps/details?id=net.osmand), store pictures.
- A row of pills that scrolls, the main one filled, with Save and Share as icons at the top:
  [Google Maps](https://play.google.com/store/apps/details?id=com.google.android.apps.maps), store picture.
- Two large buttons with words at the bottom, Share at the top: [Komoot](https://apps.apple.com/us/app/id447374873) and
  [AllTrails](https://apps.apple.com/us/app/id405075943), store pictures.
- Material puts a button's icon in front of the word, so tiles deviate on Android.

## Answer to a press (December 2026, #1887)

- Apple Maps on iOS 27.3, used and measured frame by frame: a round button shrinks by 2.5 %, a card by 1.5 %, in 0.2 s.
  Rows of a list do not shrink, they turn grey. Glass buttons have the system's own effect.

## Waiting for content (December 2026, #1926)

- Under 1 s show nothing: a flash
  [makes people feel they cannot keep up](https://www.nngroup.com/articles/skeleton-screens/). Up to 10 s a skeleton for
  a whole page or a spinner for one part. From 10 s on
  [say how far it is](https://www.nngroup.com/articles/progress-indicators/). Never a still "Loading..." text.
- A skeleton with only header, footer and an empty middle looks broken (same source).
- Data on the device is [shown at once](https://developer.android.com/topic/architecture/data-layer/offline-first),
  without waiting for the network.
- Not found: guidance for a form that waits for its values.

## Notification inbox (January 2027, #1284)

- No guideline describes the look of an unread row in an inbox inside an app. Apple's
  [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) gives the order of
  a row (a small image, then the label), and its
  [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications) page says a badge only
  counts unread notifications and that nothing else should mimic one.
- Material's [Lists](https://m3.material.io/components/lists/guidelines) want a round avatar for a person and a
  rectangular image for a video, and its [Badges](https://m3.material.io/components/badges/guidelines) name the small
  badge, a plain circle, for an unread notification on a navigation item or icon.
- Unread is an [indicator](https://www.nngroup.com/articles/indicators-validations-notifications/), and people find a
  marked item faster when the marker
  [differs in color and shape](https://www.nngroup.com/articles/visual-indicators-differentiators/) than by color alone
  (tested on mobile pages).
- Other apps, read in their help only: Strava's inbox is a bell at the top right of the Home tab. Slack's Activity view
  has a numbered badge and marks an entry read when it is answered or cleared. GitHub's inbox icon has a dot for
  unread, and a press on an entry opens the conversation. None says how a row looks.
- Opened for the page and the offer to turn notifications on, not yet used: Apple's Managing notifications, Tab bars,
  Toolbars and Privacy, NN/g's articles on push notifications, permission requests and empty states, and Android's page
  on the notification permission.
- Not found: how an unread row looks in Strava. That needs the app on a device.

## Picking a place from a hierarchy (January 2027, #1994)

- A list that replaces itself level by level
  [can disorient](https://www.nngroup.com/articles/mobile-subnavigation/), and people press Android's back to go up and
  leave instead. A trail of crumbs lowers that risk. On a phone, [crumbs](https://www.nngroup.com/articles/breadcrumbs/)
  stay on one line, the last one is the current place and no link, and each is large enough for a finger. Both web.
- Apple: rows that lead into a subview take a
  [disclosure indicator](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables). A
  [path control](https://developer.apple.com/design/human-interface-guidelines/path-controls) is for the Mac only. A
  search field's [placeholder says its scope](https://developer.apple.com/design/human-interface-guidelines/search-fields).
- Material: a [list item](https://m3.material.io/components/lists/guidelines) does one thing, and
  [search](https://m3.material.io/components/search/guidelines) stands above what it searches.
- Google Drive, read in its [help](https://support.google.com/drive/answer/2375091?hl=en&co=GENIE.Platform%3DAndroid):
  choose the folder, then "Move here". Apple's Files guide names Move and no steps.
- Not found: Apple Notes, Todoist and theCrag say nothing in public on how a target is picked. No app was used on a
  device for this, so what a tap does in them is not known.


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

## A page with all items of a short list ("See all") (January 2027, #1863)

- [Apple, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables): an arrow
  for a row that leads on, short text, a grouped style. Nothing on "See all" for iOS.
- [Apple, Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars): titles under 15 characters,
  the back symbol without a label. [Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons):
  a sort button may open a menu of attributes.
- [Material, Lists](https://m3.material.io/components/lists/guidelines): pictures at the start, meta text at the end, a
  row opens a page. [App bars](https://m3.material.io/components/app-bars/guidelines): one or two actions, avoid a
  button that opens a menu.
- [NN/g, Infinite scrolling](https://www.nngroup.com/articles/infinite-scrolling-tips/): no way of paging is best, and
  "back" must return to the place in the list. [Empty states](https://www.nngroup.com/articles/empty-state-interface-design/):
  say that there is no content, not while it loads, and how to fill it.
- Apps: of ten help pages opened, only [Google Maps' help](https://support.google.com/maps/answer/3184808?co=GENIE.Platform%3DAndroid)
  was on point: "See all" under "You" opens the full list on a page. Strava, Goodreads, Mountain Project, theCrag,
  Untappd, Apple Music, Apple Maps and AllTrails did not open or were silent; none was used on a device.
