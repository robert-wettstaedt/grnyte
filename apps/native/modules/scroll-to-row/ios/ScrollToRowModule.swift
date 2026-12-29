import ExpoModulesCore
import ExpoUI

public final class ScrollToRowModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ScrollToRow")

    // Never unregistered: on a reload this one can go after the next one came, and would take its modifier along.
    OnCreate {
      ViewModifierRegistry.register("scrollToRow") { params, appContext, _ in
        try ScrollToRowModifier(from: params, appContext: appContext)
      }
    }
  }
}
