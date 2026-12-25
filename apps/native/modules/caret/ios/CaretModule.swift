import ExpoModulesCore
import UIKit

public final class CaretModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Caret")

    // SwiftUI scrolls to a field when it takes the focus, but not as a field of several lines grows.
    AsyncFunction("show") {
      let window = UIApplication.shared.connectedScenes
        .compactMap { ($0 as? UIWindowScene)?.keyWindow }
        .first
      guard let window, let field = Self.focused(in: window), let end = field.selectedTextRange?.end else { return }
      var parent = field.superview
      while let view = parent, !(view is UIScrollView) { parent = view.superview }
      guard let page = parent as? UIScrollView else { return }
      field.layoutIfNeeded()
      page.scrollRectToVisible(
        field.convert(field.caretRect(for: end), to: page).insetBy(dx: 0, dy: -12),
        animated: !UIAccessibility.isReduceMotionEnabled
      )
    }.runOnQueue(.main)
  }

  private static func focused(in view: UIView) -> UITextView? {
    if view.isFirstResponder { return view as? UITextView }
    for child in view.subviews {
      if let found = focused(in: child) { return found }
    }
    return nil
  }
}
