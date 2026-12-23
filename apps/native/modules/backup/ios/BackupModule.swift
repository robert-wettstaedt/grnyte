import ExpoModulesCore

public final class BackupModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Backup")

    // On a folder it covers what is in it, files created later included.
    Function("exclude") { (url: URL) in
      var url = url
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
    }
  }
}
