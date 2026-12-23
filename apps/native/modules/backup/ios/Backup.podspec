Pod::Spec.new do |s|
  s.name = 'Backup'
  s.version = '1.0.0'
  s.summary = 'Keeps a folder out of device and iCloud backups'
  s.author = 'grnyte'
  s.homepage = 'https://grnyte.rocks'
  s.license = 'UNLICENSED'
  s.platforms = { :ios => '26.0' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
