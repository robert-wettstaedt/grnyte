# guidebook/forecast Specification

## Purpose

Shows a third-party climbing forecast (CondiCaster's CondiScore for the nearest public CondiCaster crag) on a
region's area, sector, block and route pages, without revealing where the region's areas are. A "CondiCaster
crag" is CondiCaster's public record, never a grnyte area, sector or block.

## Requirements

### Requirement: The forecast is switched on per region by an admin

The forecast SHALL be off for a region until one of its admins switches it on. Only a region admin SHALL be able
to change the setting. Every member of the region SHALL be able to see whether it is on.

#### Scenario: A new region has the forecast off

- **WHEN** a region is created
- **THEN** the forecast is off for it and none of its pages shows a forecast pill

#### Scenario: An admin switches the forecast on

- **WHEN** a region admin opens the region's forecast screen and switches the forecast on
- **THEN** the region's area, sector, block and route pages can show the forecast for every member

#### Scenario: A member who is not an admin sees the state

- **WHEN** a member without the admin role opens the region screen
- **THEN** the forecast row shows On or Off as a read-only value with no way to change it

#### Scenario: A non-admin tries to change the setting

- **WHEN** a member without the admin role sends the change directly
- **THEN** the server refuses it and the setting stays as it was

### Requirement: The setting states what is sent

The screen that holds the switch SHALL state that pages show the forecast of a nearby public crag on
CondiCaster, that grnyte sends CondiCaster a position rounded to about 10 km, and that it never sends an exact
location or anything about members.

#### Scenario: An admin reads the screen before switching on

- **WHEN** a region admin opens the region's forecast screen
- **THEN** the screen shows that statement and the attribution "Data provided by CondiCaster" next to the switch

### Requirement: Switching the forecast off removes the region's forecast data

When a region admin switches the forecast off, the system SHALL delete every stored forecast record, match and
grid cell of that region, so that the synced ones leave each member's device on its next sync.

#### Scenario: An admin switches the forecast off

- **WHEN** a region admin switches the forecast off
- **THEN** no forecast record or match of that region remains stored, and its pages stop showing the pill on every member's device once it has synced

#### Scenario: The forecast is switched on again

- **WHEN** a region admin switches the forecast back on and a member opens an area page online
- **THEN** the forecast is requested again and shows as for a region switched on for the first time

### Requirement: Deleting a region, area or block is not held up by forecast data

Deleting a region, or permanently deleting an area or a block, SHALL succeed when forecast records or matches
refer to it, and SHALL remove them.

#### Scenario: A region with forecast data is deleted

- **WHEN** the owner deletes a region that has forecast records and matches
- **THEN** the deletion succeeds and none of them remains

### Requirement: Only a coarse position leaves grnyte

For a region with the forecast on, the server SHALL send CondiCaster's lookup only the centre of the 0.1 degree
grid cell that contains the page's point. It SHALL NOT send an exact location, an area, block or route name, or
any data about a member. For a region with the forecast off it SHALL send nothing. The device SHALL send grnyte's
server only the kind and id of the area, block or route.

#### Scenario: A lookup for an opted-in region

- **WHEN** the server looks up a CondiCaster crag for a page whose point is 46.5712, 9.4478
- **THEN** the only coordinates in the request to CondiCaster are 46.55, 9.45

#### Scenario: A region with the forecast off

- **WHEN** a member opens any page of a region with the forecast off
- **THEN** no request about that region reaches CondiCaster

#### Scenario: The setting is switched off while a refresh is under way

- **WHEN** an admin switches the forecast off after a refresh was accepted and before it has asked CondiCaster
- **THEN** nothing is stored for that region, and no request for it is started after the switch-off; a request already on its way may complete, and its answer is discarded

### Requirement: Nothing about one region is observable from another

Forecast records, matches and grid cells SHALL be kept per region. A refresh in one region SHALL NOT reuse,
copy or reveal the existence, content or timing of another region's forecast data.

#### Scenario: Two regions over the same CondiCaster crag

- **WHEN** a member of a second opted-in region opens a page matched to a CondiCaster crag that the first region fetched an hour ago
- **THEN** the second region makes its own lookup and its own request, and its records carry its own fetch time

### Requirement: Moving an area or splitting a region keeps forecast data with its region

When an operator moves an area to another region or splits a region, the system SHALL NOT leave a forecast
match or record of the moved areas and blocks readable by the members of the region they left. The moved pages
SHALL get their forecast again on their next visit.

#### Scenario: An area with a match is moved

- **WHEN** an operator moves an area that has a forecast match to another region with the forecast on
- **THEN** the old region's members no longer sync that match, and the area's page in the new region shows a pill after its next visit online

### Requirement: A page's point comes from stored locations

The server SHALL derive the point for a block from the block's own location, and otherwise from its area. It
SHALL derive the point for an area or sector from the centre of the locations of the blocks beneath it at any
depth, and otherwise from the centre of its parking locations. A route SHALL use its block. Deleted and merged
areas and blocks SHALL NOT count; an estimated block location SHALL count.

#### Scenario: A block with its own location

- **WHEN** the forecast is requested for a block that has a location
- **THEN** the block's location is the point

#### Scenario: A block without a location

- **WHEN** the forecast is requested for a block that has no location
- **THEN** the point is that of the block's area

#### Scenario: An area that holds other areas

- **WHEN** the forecast is requested for an area whose sectors hold located blocks
- **THEN** the point is the centre of all those blocks' locations

#### Scenario: An area with parking only

- **WHEN** the forecast is requested for an area with no located block and one parking location
- **THEN** the parking location is the point

#### Scenario: Nothing to derive a point from

- **WHEN** the forecast is requested for an area with no located block and no parking location
- **THEN** the area is recorded as having no CondiCaster crag and its pages show no pill

### Requirement: A page is matched to the nearest CondiCaster crag

The server SHALL match a grid cell to the nearest CondiCaster crag the lookup returns within 10 km of the cell's
centre, and SHALL keep that match for the region. An area's or block's match SHALL be reused for 30 days without
deriving its point again, and then derived anew on its next refresh. A cell for which the lookup returned no crag
SHALL be asked again only after 30 days.

#### Scenario: Two areas of one region in one grid cell

- **WHEN** the forecast is requested for two areas of a region whose points fall into the same grid cell
- **THEN** CondiCaster's lookup is asked once and both areas show the same CondiCaster crag

#### Scenario: No CondiCaster crag within reach

- **WHEN** the lookup returns no crag for a cell
- **THEN** pages in that cell show no pill, and the lookup is not asked again for that cell for 30 days

#### Scenario: A block is moved within 30 days

- **WHEN** a block with a stored match is moved to another grid cell and its page is opened a day later
- **THEN** no lookup is made and the stored match is used

#### Scenario: A match older than 30 days

- **WHEN** a page whose stored match is 31 days old is opened online, whether or not it has a CondiCaster crag
- **THEN** its point is derived again and its match is renewed

### Requirement: Pages show a forecast pill above the action buttons

Area, sector, block and route pages of a region with the forecast on SHALL show a pill above the action buttons:
beside the location status where that is a distance, below it where it says that the location is missing or
approximate, and alone where the page has none. The pill SHALL say that it is the
forecast and show the CondiScore for the current hour at the matched CondiCaster crag, out of 5 and in
CondiCaster's colour for that score. It SHALL NOT put the score into words of grnyte's own, and SHALL NOT sit in
the page title or header.

#### Scenario: A page with a forecast on the device

- **WHEN** a member opens a block page whose forecast is already on the device
- **THEN** the pill shows "Forecast" and the current hour's score out of 5 from the first frame

#### Scenario: The service has no score for this hour

- **WHEN** a member opens a page whose forecast has no score for the current hour
- **THEN** the pill shows "Forecast" alone and still opens the forecast screen

#### Scenario: An area that is not a sector

- **WHEN** a member opens the page of an area of type area, which shows no location status
- **THEN** the line shows the pill alone

#### Scenario: A route page

- **WHEN** a member opens a route page
- **THEN** the pill shows the forecast of the route's block

#### Scenario: A block that was never requested

- **WHEN** a member opens the page of a block with no match of its own while its area has one
- **THEN** the pill shows the area's forecast

### Requirement: Nothing moves when the pill arrives or stays away

On a page of a region with the forecast on, the pill's line SHALL keep its height from the first frame whether
or not a pill shows. While a refresh for the page is under way and there is no forecast to show, the pill's place
SHALL show a placeholder of the pill's size. The placeholder SHALL end when the refresh ends: with the pill, or
with an empty place.

#### Scenario: First visit to an area nobody opened before

- **WHEN** a member opens an area page online and no match for it is on the device
- **THEN** a pill-sized placeholder shows, and the pill replaces it in the same place when the forecast arrives, without the member reopening the page and without the action buttons moving

#### Scenario: The refresh ends without a forecast

- **WHEN** the refresh ends and there is no CondiCaster crag, no API key, or the service refused
- **THEN** the placeholder ends, the place stays empty, and the action buttons do not move

#### Scenario: Offline with nothing on the device

- **WHEN** a member opens a page offline and no forecast for it is on the device
- **THEN** no placeholder and no pill shows, and the line keeps its height

### Requirement: A press on the pill opens the forecast screen

A press on the pill SHALL open a forecast screen with its own address under the area, block or route the member
came from: `/areas/[id]/forecast`, `/blocks/[id]/forecast` or `/routes/[id]/forecast`. The screen SHALL open in
the surface of the page it came from, and Back SHALL return to that page.

#### Scenario: From a route page

- **WHEN** a member presses the pill on a route page
- **THEN** the route's forecast screen opens in the route's own column, and neither the block page nor the map appears

#### Scenario: From an area page on a wide screen

- **WHEN** a member presses the pill on an area page at 1280 by 800
- **THEN** the forecast screen opens in the side panel beside the map

#### Scenario: Another panel is open

- **WHEN** the More menu is open on a wide screen and the member reaches the forecast screen
- **THEN** the More menu is closed, and the two are never visible at the same time

### Requirement: The forecast screen shows the forecast and its source

The forecast screen SHALL show the matched CondiCaster crag's name, the current hour's score, sunrise and sunset,
a day card for today and each of the next two days (score, highest and lowest temperature), today by the hour
(score, temperature, humidity, rain, wind) and CondiCaster's explanation as plain text when one was returned.
Today by the hour SHALL be a chart that shows the whole day without scrolling sideways, each score in CondiCaster's
colour, with the values of one hour beside it: the current hour until the member picks another, by touch, mouse or
keyboard. The screen SHALL show when the data was fetched, the attribution "Data provided by CondiCaster" linked to
https://condicaster.wtf, and a note that the values are estimates.

#### Scenario: A full forecast

- **WHEN** a member opens the forecast screen and all records are on the device
- **THEN** the screen shows the crag name, the current score, sunrise and sunset, three day cards, the hourly values for today, the fetch time, the attribution and the estimate note

#### Scenario: A value the service marks unavailable

- **WHEN** a record carries no value for a field
- **THEN** the field shows as unavailable, never as zero

#### Scenario: A member looks at another hour

- **WHEN** a member presses or drags to an hour in the chart, or moves to it with the arrow keys
- **THEN** the hour and its score, temperature, humidity, rain and wind show beside the chart

#### Scenario: No wording of grnyte's own

- **WHEN** the screen shows a score
- **THEN** no word label and no recommendation accompanies it

#### Scenario: Text from the service that contains markup

- **WHEN** the explanation or the crag name returned by the service contains HTML or Markdown
- **THEN** it is shown as literal text

### Requirement: A day that has passed is not shown

The pill and the forecast screen SHALL NOT show a record whose date, in the matched CondiCaster crag's timezone,
lies before today.

#### Scenario: Yesterday's hourly record is all the device has

- **WHEN** a member opens a page offline and the only hourly record on the device is for yesterday
- **THEN** no pill shows

### Requirement: Forecasts are requested only when someone looks

Opening an area, sector, block or route page online SHALL request the summary, which is the hourly record for
today. Opening the forecast screen online SHALL also request the daily records for today and the next two days.
The system SHALL NOT request a forecast for a page nobody has opened. Any member who can read the region SHALL be
able to cause a request; someone who cannot read it SHALL be refused.

#### Scenario: A member only glances at the pill

- **WHEN** a member opens a block page online and no fresh forecast exists
- **THEN** exactly one forecast request reaches CondiCaster, for today's hourly record

#### Scenario: A member opens the forecast screen

- **WHEN** that member then opens the forecast screen
- **THEN** three more requests reach CondiCaster, for the daily records of today and the next two days

#### Scenario: Someone outside the region

- **WHEN** a signed-in person who is not a member of the region asks for a refresh of one of its areas
- **THEN** the server refuses and no request reaches CondiCaster

### Requirement: A fetched record is reused within its region

A fetched hourly record SHALL be reused for six hours, and a fetched daily record for 24 hours, by every member of the region, without another request to
CondiCaster, whatever the device asks. Two requests of one region for the same record arriving together SHALL
cause one request to CondiCaster.

#### Scenario: A second member within six hours

- **WHEN** a second member of the region opens a page over the same CondiCaster crag two hours after the first
- **THEN** no request reaches CondiCaster and the second member sees the same forecast

#### Scenario: A device asks again early

- **WHEN** a device sends a refresh for a record that is one hour old
- **THEN** no request reaches CondiCaster

#### Scenario: The day cards within 24 hours

- **WHEN** a member opens the forecast screen ten hours after the daily records were fetched
- **THEN** no request for a daily record reaches CondiCaster, and the day cards show their fetch time

#### Scenario: After six hours

- **WHEN** a member opens the page seven hours after the last fetch
- **THEN** the hourly record is requested again

### Requirement: A region has a daily request budget

The server SHALL send at most 20 requests to CondiCaster per region and UTC day, lookups included, and nothing
more for that region until the next UTC day. Each region SHALL have its own budget, whoever owns it. Deleting or
handing over a region and founding another SHALL NOT buy its owner a fresh budget, and the count SHALL NOT hold up the deletion
of an account.

#### Scenario: An owner deletes a spent region and founds another

- **WHEN** an account whose regions have together caused as many requests today as its allowed number of regions permits deletes one and founds a new one
- **THEN** a refresh in the new region sends nothing until the next UTC day

#### Scenario: An owner of more regions than one account may found

- **WHEN** one account owns five regions after a split and three of them have reached their budget
- **THEN** a refresh in the fourth is still sent

#### Scenario: A region is handed over

- **WHEN** a region that caused requests today is handed to another account
- **THEN** today's count stays with the account that owned it this morning, and the region keeps what is left of its own budget

#### Scenario: An owner deletes their account

- **WHEN** an account whose region caused requests today is deleted
- **THEN** the deletion succeeds

#### Scenario: One owner with several regions

- **WHEN** one account owns three regions and the first has reached its budget
- **THEN** a refresh in the second is still sent

#### Scenario: A region reaches its budget

- **WHEN** a region has caused 20 requests today and a member opens a page whose forecast is stale
- **THEN** no request reaches CondiCaster and the page keeps what it has

#### Scenario: One region's budget does not touch another's

- **WHEN** one region has reached its budget
- **THEN** a refresh in another region is still sent

#### Scenario: The next day

- **WHEN** the UTC day changes
- **THEN** the region can cause requests again

### Requirement: An earlier forecast stays visible when a refresh fails

When CondiCaster refuses a request because the allowance is spent, is unavailable, does not answer in time, or
answers with an error, or when the region's budget is spent, the system SHALL keep showing the last fetched
forecast with its fetch time and SHALL NOT show an error. A page whose forecast was never fetched SHALL show no
pill. When the service names a time to retry after, the system SHALL NOT ask again for that region before it.

#### Scenario: The daily allowance is spent

- **WHEN** CondiCaster answers 429 for a record that was fetched nine hours ago
- **THEN** the pill and the forecast screen keep showing that record with its fetch time

#### Scenario: Never fetched and the allowance is spent

- **WHEN** CondiCaster answers 429 for a page whose forecast was never fetched
- **THEN** the page shows no pill and no error

#### Scenario: The service does not answer

- **WHEN** CondiCaster does not answer within the time limit
- **THEN** the refresh ends, the page shows what it had, and no error is shown

### Requirement: The forecast is readable offline

A region's forecast records and matches SHALL sync to every member of the region who may read it, so that the
pill and the forecast screen show what was last fetched while the device is offline. A refresh SHALL NOT be sent
or kept for later while the device is offline.

#### Scenario: At the rock without a connection

- **WHEN** a member opens a route page offline and today's hourly record for its block reached the device earlier
- **THEN** the pill shows, and the forecast screen shows today by the hour

#### Scenario: A forecast requested by someone else

- **WHEN** one member's page view caused a forecast to be fetched and another member of the region syncs
- **THEN** the other member can read that forecast offline without having opened the page

#### Scenario: Reconnecting

- **WHEN** a device that opened pages offline and left them comes back online
- **THEN** no refresh for those pages is sent

### Requirement: Values follow the member's units and the crag's time

Temperature, wind and rain SHALL be shown in the member's unit system. Days, hours, sunrise and sunset SHALL be
shown in the matched CondiCaster crag's timezone, and in UTC when the service returned none or one that is not a
valid timezone.

#### Scenario: A member with imperial units

- **WHEN** a member whose unit system is imperial opens the forecast screen
- **THEN** temperatures show in degrees Fahrenheit, wind in miles per hour and rain in inches

#### Scenario: A crag in another timezone

- **WHEN** the matched CondiCaster crag's timezone differs from the device's
- **THEN** "today" and the hours shown are the crag's

### Requirement: A new ascent dated today starts with the forecast's conditions

In a region with the forecast on, the form for a new ascent dated today SHALL start with the temperature and
humidity of the current hour's record of the route's forecast, when that record is on the device as the form
opens. The conditions section SHALL then be open and name the CondiCaster forecast as the source. The form SHALL
NOT overwrite a value the member entered, SHALL NOT fill in a value the form's field would not accept, and
logging an ascent SHALL NOT cause a request to CondiCaster.

#### Scenario: Logging at the rock

- **WHEN** a member opens the form for a new ascent on a route whose current-hour record shows 8.4 degrees and 62 percent
- **THEN** the conditions section is open with 8 degrees and 62 percent and the line naming the CondiCaster forecast

#### Scenario: Offline

- **WHEN** the member opens that form offline and today's hourly record reached the device earlier
- **THEN** the values are filled in the same way and no refresh is sent

#### Scenario: No record on the device as the form opens

- **WHEN** no current-hour record for the route is on the device as the form opens
- **THEN** the conditions section stays closed and empty for that visit, and nothing in the form moves later

#### Scenario: A weak connection before the first sync

- **WHEN** a member opens the form online before the device has finished syncing and no record for the route is on the device
- **THEN** the form opens without waiting for the sync, with the conditions section closed and empty

#### Scenario: A temperature the field does not accept

- **WHEN** the current-hour record shows minus 12 degrees Celsius and 70 percent
- **THEN** the temperature stays empty, the humidity is filled in, and the ascent can be saved

#### Scenario: The date is changed to yesterday

- **WHEN** the member changes the date to yesterday without having changed the filled-in values
- **THEN** the values and the line are removed, and changing the date back does not fill them in again

#### Scenario: The member changed a value

- **WHEN** the member changes the filled-in temperature and then changes the date to yesterday
- **THEN** the member's temperature stays

#### Scenario: A refused ascent is reopened

- **WHEN** a member reopens an ascent that was refused, in which they had cleared the conditions
- **THEN** nothing is filled in

#### Scenario: Editing an ascent

- **WHEN** a member opens an existing ascent without conditions for editing
- **THEN** nothing is filled in

#### Scenario: A region with the forecast off

- **WHEN** a member opens the form for a new ascent in a region with the forecast off
- **THEN** nothing is filled in

### Requirement: Development never spends the allowance

Every request to CondiCaster SHALL go through one place that answers from hand-written fixtures when the fixture
setting is on. The fixture setting SHALL be on for automated tests, the local stack, the throwaway stack and CI.
With the fixture setting off and no API key, the system SHALL show no forecast and SHALL NOT answer from
fixtures. Data stored while the fixture setting was on SHALL NOT be shown or requested once it is off.

#### Scenario: A test run

- **WHEN** the test suite runs
- **THEN** no request leaves for CondiCaster

#### Scenario: Production without a key

- **WHEN** the deployed app has neither an API key nor the fixture setting
- **THEN** pages show no pill and no fixture data

#### Scenario: Fixture data is recognisable

- **WHEN** the fixture setting is on
- **THEN** the matched crag's name shown is one that cannot be mistaken for a real CondiCaster crag

#### Scenario: The fixture setting was on against a real database

- **WHEN** the fixture setting is switched off after fixture data was stored
- **THEN** that data is not shown, the fixture crag is never requested from CondiCaster, and the next refresh replaces it

### Requirement: An admin is told the feature exists

An admin of a region with the forecast off SHALL see one dismissible hint on area pages that leads to the
region's forecast screen. A dismissed hint SHALL stay dismissed on that device. A member who is not an admin
SHALL never see it.

#### Scenario: An admin of a region with the forecast off

- **WHEN** a region admin opens an area page of a region with the forecast off
- **THEN** a hint about the forecast shows with a link to the region's forecast screen

#### Scenario: The hint is dismissed

- **WHEN** the admin dismisses the hint and opens another area page on the same device
- **THEN** the hint does not show

#### Scenario: A member who is not an admin

- **WHEN** a member without the admin role opens an area page of a region with the forecast off
- **THEN** no hint shows

### Requirement: The privacy notice and the FAQ describe the outward flow

The privacy notice SHALL state, in each language it is published in, that a region whose admin switches the
forecast on sends a position rounded to about 10 km from grnyte's server to CondiCaster, and never an exact
location or personal data. The FAQ SHALL explain what the forecast is and what is sent.

#### Scenario: A reader of the German privacy notice

- **WHEN** someone reads the German privacy notice
- **THEN** it names CondiCaster as a recipient of the rounded position for regions with the forecast on
