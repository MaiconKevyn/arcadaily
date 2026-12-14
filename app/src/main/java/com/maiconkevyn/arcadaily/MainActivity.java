package com.maiconkevyn.arcadaily;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.WindowInsets;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;

public final class MainActivity extends Activity {
    private WebView view;

    @Override @SuppressLint("SetJavaScriptEnabled")
    public void onCreate(Bundle saved) {
        super.onCreate(saved);
        view = new WebView(this);
        view.setBackgroundColor(0xffffca9f);
        view.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            view.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.view.ViewGroup.MarginLayoutParams lp = (android.view.ViewGroup.MarginLayoutParams) v.getLayoutParams();
                lp.setMargins(safe.left, safe.top, safe.right, safe.bottom);
                v.setLayoutParams(lp);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(view);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::onBackPressed);
        }
        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setTextZoom(100);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        view.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return loader.shouldInterceptRequest(req.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) { return true; }
        });
        view.addJavascriptInterface(new Feedback(), "Device");
        view.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }
    private final class Feedback {
        @JavascriptInterface public void feedback(int kind) {
            view.post(() -> {
                int effect = HapticFeedbackConstants.VIRTUAL_KEY;
                if (Build.VERSION.SDK_INT >= 30 && kind != 0) {
                    effect = kind == 1 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.REJECT;
                } else if (kind == 0 && Build.VERSION.SDK_INT >= 27) {
                    effect = HapticFeedbackConstants.KEYBOARD_TAP;
                }
                view.performHapticFeedback(effect);
            });
        }
    }
    @Override public void onBackPressed() {
        view.evaluateJavascript("window.arcBack && window.arcBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }
    @Override protected void onPause() {
        view.evaluateJavascript("window.arcPause && window.arcPause()", null);
        view.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        view.onResume();
    }
    @Override protected void onDestroy() {
        view.destroy();
        super.onDestroy();
    }
}
