// The async generator plugin is what the PowerSync SDK's README asks of Expo apps.
module.exports = function (api) {
  api.cache(true)
  return {
    plugins: ['@babel/plugin-transform-async-generator-functions'],
    presets: ['babel-preset-expo'],
  }
}
