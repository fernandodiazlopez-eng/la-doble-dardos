package es.ladoble.marcador;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import java.io.IOException;
import java.net.URLConnection;

public class MarcadorActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        WebView board = new WebView(this);
        board.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        board.getSettings().setJavaScriptEnabled(true);
        board.getSettings().setDomStorageEnabled(true);
        board.getSettings().setAllowFileAccess(false);
        board.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!"app.ladoble.local".equals(request.getUrl().getHost())) return null;
                String path = request.getUrl().getPath().substring(1);
                if (path.isEmpty()) path = "index.html";
                String type = path.endsWith(".js") ? "application/javascript" : URLConnection.guessContentTypeFromName(path);
                try { return new WebResourceResponse(type, null, getAssets().open(path)); }
                catch (IOException missing) { return null; }
            }
        });
        setContentView(board);
        board.loadUrl("https://app.ladoble.local/index.html");
    }
}
