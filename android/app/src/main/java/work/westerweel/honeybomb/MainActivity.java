package work.westerweel.honeybomb;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.Map;

/**
 * Honeybomb's Android app (docs/how-to/android.md): the puzzle pages from inside the app.
 *
 * The site has several pages in folders (/puzzels/, /klassiek/sudoku/, /about), as Cloudflare Pages
 * serves them. Capacitor's own server answers every path without a file extension with the root
 * index.html (one-page apps), which here would be the Honeybomb game. So a request for a folder that
 * has an index.html in the app is answered with that file; the address the page sees stays the same,
 * so every link and script works as on the website.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Bridge bridge = getBridge();
        if (bridge == null) return;
        WebView webView = bridge.getWebView();
        // The first page (server.appStartPath, /puzzels/index.html) needs no rewrite; links do.
        FolderPages client = new FolderPages(bridge);
        bridge.setWebViewClient(client);
        webView.setWebViewClient(client);
        // The pages have their own dark colours (prefers-color-scheme, public/css/tokens.css): the
        // WebView must never darken them by itself on top of that.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(webView.getSettings(), false);
        }
    }

    /** Capacitor's client, with folder paths of the app's own host mapped to their index.html. */
    static final class FolderPages extends BridgeWebViewClient {

        private final Bridge bridge;

        FolderPages(Bridge bridge) {
            super(bridge);
            this.bridge = bridge;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri page = folderPage(request.getUrl());
            if (page != null) {
                return bridge.getLocalServer().shouldInterceptRequest(new Rewritten(request, page));
            }
            return super.shouldInterceptRequest(view, request);
        }

        /** The index.html for a folder path of the app's own host, or null (then Capacitor answers as usual). */
        private Uri folderPage(Uri url) {
            // only the app's own origin (https://localhost, no port), never another site or scheme
            if (url == null || !bridge.getScheme().equals(url.getScheme()) || url.getPort() != -1 || !bridge.getHost().equals(url.getHost())) return null;
            String path = url.getPath();
            if (path == null || path.equals("/") || path.isEmpty()) return null;
            String last = url.getLastPathSegment();
            if (last != null && last.contains(".")) return null;
            if (path.contains("..")) return null;
            String file = (path.endsWith("/") ? path : path + "/") + "index.html";
            if (!assetExists("public" + file)) return null;
            return url.buildUpon().path(file).build();
        }

        private boolean assetExists(String name) {
            try (InputStream in = bridge.getContext().getAssets().open(name)) {
                return true;
            } catch (IOException e) {
                return false;
            }
        }
    }

    /** The same request with another URL. */
    static final class Rewritten implements WebResourceRequest {

        private final WebResourceRequest original;
        private final Uri url;

        Rewritten(WebResourceRequest original, Uri url) {
            this.original = original;
            this.url = url;
        }

        @Override
        public Uri getUrl() {
            return url;
        }

        @Override
        public boolean isForMainFrame() {
            return original.isForMainFrame();
        }

        @Override
        public boolean isRedirect() {
            return original.isRedirect();
        }

        @Override
        public boolean hasGesture() {
            return original.hasGesture();
        }

        @Override
        public String getMethod() {
            return original.getMethod();
        }

        @Override
        public Map<String, String> getRequestHeaders() {
            return original.getRequestHeaders();
        }
    }
}
