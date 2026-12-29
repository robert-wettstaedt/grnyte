Pod::Spec.new do |s|
  s.name = 'ScrollToRow'
  s.version = '1.0.0'
  s.summary = 'An Expo UI modifier that scrolls a SwiftUI form to one of its rows'
  s.author = 'grnyte'
  s.homepage = 'https://grnyte.rocks'
  s.license = 'UNLICENSED'
  s.platforms = { :ios => '26.0' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.dependency 'ExpoUI'
  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
