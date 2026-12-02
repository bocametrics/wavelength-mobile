import Capacitor
import UIKit

class WavelengthBridgeViewController: CAPBridgeViewController {
    private var localClockObservers: [NSObjectProtocol] = []

    deinit {
        for observer in localClockObservers { NotificationCenter.default.removeObserver(observer) }
    }

    override open func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(WidgetSnapshotPlugin())
        // These observers run only when iOS gives the app execution time.
        // They are not a background task and do not extend the finite horizon.
        for observer in localClockObservers { NotificationCenter.default.removeObserver(observer) }
        localClockObservers = [
            (UIApplication.didBecomeActiveNotification, "active"),
            (UIApplication.significantTimeChangeNotification, "clock"),
            (NSNotification.Name.NSSystemTimeZoneDidChange, "zone")
        ].map { name, reason in
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                self?.webView?.evaluateJavaScript(
                    "window.dispatchEvent(new CustomEvent('wavelengthNativeTimeChange', {detail:{reason:'\(reason)'}}));",
                    completionHandler: nil
                )
            }
        }
    }
}
