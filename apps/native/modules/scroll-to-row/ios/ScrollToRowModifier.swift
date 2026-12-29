import ExpoModulesCore
import SwiftUI

/// Scrolls a form to the row with the `id` in `row`, also to one that SwiftUI has dropped because it is far away.
internal struct ScrollToRowModifier: ViewModifier, Record {
  @Field var row: String = ""
  /// Counts the asks: each new one scrolls, also to the same row.
  @Field var ask: Int = 0
  /// Whether the row's own field has the focus. A keyboard for another field moves nothing.
  @Field var focused: Bool = false
  @Field var animated: Bool = true

  @State private var askedAt = Date.distantPast
  /// `focused`, for what runs later: this struct is a copy from before.
  @State private var typing = false

  func body(content: Content) -> some View {
    ScrollViewReader { form in
      content
        .onChange(of: ask) {
          askedAt = .now
          scroll(form)
        }
        // iOS keeps only the text field clear of the keyboard, not the error below it.
        .onChange(of: focused) {
          typing = focused
          if focused { scrollAgain(form) }
        }
        // The above does nothing for a keyboard that closes and opens again, and the form still settles after this.
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardDidShowNotification)) { _ in
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
            if typing { scrollAgain(form) }
          }
        }
    }
  }

  private func scrollAgain(_ form: ScrollViewProxy) {
    if askedAt.timeIntervalSinceNow > -3 { scroll(form) }
  }

  private func scroll(_ form: ScrollViewProxy) {
    withAnimation(animated ? .default : nil) { form.scrollTo(row) }
  }
}
