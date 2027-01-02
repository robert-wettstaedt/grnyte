## ADDED Requirements

### Requirement: The iOS bar follows the list of its page

On iOS the bar of a page with a list SHALL follow that list: a large title SHALL fold into the bar while the list
scrolls down, and a second tap on the page's tab SHALL scroll the list to its top.

#### Scenario: The feed is scrolled

- **WHEN** the reader scrolls the feed down on an iPhone
- **THEN** the large title "Feed" folds into the bar and no longer stands over the entries

#### Scenario: A tab is tapped a second time

- **WHEN** the reader has scrolled the feed or the profile down and taps its tab again
- **THEN** the list scrolls to its top
