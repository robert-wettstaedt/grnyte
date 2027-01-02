## ADDED Requirements

### Requirement: In the native app a stream that fails shows the unavailable state

The native app SHALL play a video from its HLS playlist and SHALL have no embedded player to fall back to. When the
stream fails, the viewer SHALL show the unavailable notice in place of the video and SHALL keep its controls shown.
When the connection or the session comes back while the notice shows, the app SHALL load the video again.

#### Scenario: The stream fails

- **WHEN** a video's stream cannot be loaded in the app
- **THEN** the page shows that the video is unavailable, and the bar with the close button stays visible

#### Scenario: The connection comes back

- **WHEN** a video failed while the phone was offline and the phone is online again
- **THEN** the video loads and plays without the reader paging away and back

### Requirement: In the native app speed is picked from the system's menu

In the native app the speed control SHALL open the system's menu with the six speeds and a mark on the current one.
On Android the controls SHALL stay visible while the menu is open. On iOS the system does not tell when its menu opens
or closes, and no press on its button reaches the app: picking a speed SHALL restart the 3 second wait, and the menu
SHALL stay open and usable if the controls hide under it.

#### Scenario: Choosing a speed in the app

- **WHEN** a reader presses the speed control and picks 0.5x
- **THEN** the menu closes, the video plays at half speed and the control reads 0.5x

#### Scenario: A menu left open on iOS

- **WHEN** a reader opens the speed menu of a playing video on an iPhone and waits longer than 3 seconds
- **THEN** the menu is still open, and picking a speed sets it and shows the controls

### Requirement: In the native app sound is remembered until the app is closed

In the native app a reader's mute or unmute choice SHALL apply to later videos until the app is closed, and videos
SHALL start muted before any such choice. A muted video SHALL NOT stop audio that another app plays.

#### Scenario: Music in the background

- **WHEN** a reader opens a video while another app plays music and has not unmuted
- **THEN** the video plays without sound and the music keeps playing

#### Scenario: Unmuting holds

- **WHEN** a reader unmutes a video, closes the viewer and opens another video
- **THEN** that video plays with sound

### Requirement: In the native app a tap answers once it cannot become a double tap

In the native app a tap on the media SHALL toggle the controls once the double tap window has passed, for revealing as
for hiding, so that a double tap zooms and never toggles.

#### Scenario: Tap while controls are hidden in the app

- **WHEN** a reader taps a playing video once while its controls are hidden
- **THEN** the controls appear after the double tap window, and the video keeps playing

### Requirement: In the native app the controls stay while a screen reader is on

While VoiceOver or TalkBack is on, the native viewer SHALL NOT hide its controls, on a timer or on a tap, so that
every control stays reachable.

#### Scenario: Playing with a screen reader

- **WHEN** a video plays for longer than 3 seconds with a screen reader on
- **THEN** the controls are still shown and every one can be focused

### Requirement: In the native app a turned phone keeps the video where it is

Turning the phone SHALL keep the video on screen at its position, at its speed, playing or paused as it was, with the
controls shown or hidden as they were.

#### Scenario: Turning a paused video

- **WHEN** a reader turns the phone while a video is paused at 0:12 at 0.5x
- **THEN** the video is still paused at 0:12 at 0.5x
