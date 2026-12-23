/** What React Native's `Share.share` takes for a link: iOS previews a `url`, Android reads only the `message`. */
export const shareContent = (platform: string, link: string) => (platform === 'ios' ? { url: link } : { message: link })
