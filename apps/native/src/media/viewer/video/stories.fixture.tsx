import type { ReactElement } from 'react'
import { View } from 'react-native'
import { MediaContext } from '../../access'
import { FAILED, LOADED } from '../../stories.fixture'

/** Apple's public test stream: a story has no video host. */
export const STREAM = {
  uri: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
}

/** A video id that says "fail" has no stream. */
export const withStream = (Story: () => ReactElement) => (
  <MediaContext
    value={{
      attempt: 'story',
      online: true,
      photo: () => LOADED,
      // No poster: the app's icon has another shape than the stream.
      video: (guid, file) => (file === 'playlist.m3u8' && !guid.includes('fail') ? STREAM : FAILED),
    }}
  >
    <View style={{ backgroundColor: '#000', flex: 1 }}>
      <Story />
    </View>
  </MediaContext>
)
