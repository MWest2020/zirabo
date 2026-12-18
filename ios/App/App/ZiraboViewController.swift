import UIKit
import WebKit
import Capacitor

/// Cortibo's iOS app (docs/how-to/ios.md): the puzzle pages from inside the app, at capacitor://localhost.
///
/// The site has several pages in folders (/puzzels/, /klassiek/sudoku/, /about), as Cloudflare Pages
/// serves them. Capacitor's own router answers every path without a file extension with the root
/// index.html (one-page apps), which here would be the Honeybomb game. `FolderPages` answers a folder
/// that has an index.html in the app with that file; the address the page sees stays the same, so every
/// link and script works as on the website (the Android app's MainActivity does the same).
///
/// iOS has no back button: a swipe from the left edge goes back a page, as in Safari.
class ZiraboViewController: CAPBridgeViewController {

    override func router() -> Router {
        return FolderPages()
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.allowsBackForwardNavigationGestures = true
    }
}

/// Capacitor's router, with folder paths mapped to their index.html when the app has one.
struct FolderPages: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        if let file = folderPage(path) {
            return file
        }
        var capacitor = CapacitorRouter()
        capacitor.basePath = basePath
        return capacitor.route(for: path)
    }

    /// The index.html for a folder path inside the app's files, or nil.
    func folderPage(_ path: String) -> String? {
        if path.isEmpty || path == "/" || path.contains("..") {
            return nil
        }
        if !URL(fileURLWithPath: path).pathExtension.isEmpty {
            return nil
        }
        let folder = path.hasSuffix("/") ? path : path + "/"
        let file = basePath + folder + "index.html"
        return FileManager.default.fileExists(atPath: file) ? file : nil
    }
}
