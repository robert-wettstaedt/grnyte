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
