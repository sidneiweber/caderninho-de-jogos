package app.caderninho.infantil;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.util.List;
import java.util.Locale;

/** Navegador sem barra de endereço, que só anda dentro dos sites liberados. */
public class Site extends Activity {
    private FrameLayout moldura;
    private WebView web;
    private View cheia;
    private WebChromeClient.CustomViewCallback sairDaCheia;
    private TextToSpeech fala;
    private volatile boolean falaPronta;
    private List<String> sites;

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        sites = Config.de(this).sites();
        String url = getIntent().getStringExtra("url");
        if (!Regras.liberado(url, sites)) { finish(); return; }
        fala = new TextToSpeech(getApplicationContext(), ok -> {
            if (ok != TextToSpeech.SUCCESS) return;
            fala.setLanguage(new Locale("pt", "BR"));
            falaPronta = true;
        });
        moldura = new FrameLayout(this);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Voz(), "CaderninhoVoz");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame() || Regras.liberado(r.getUrl().toString(), sites)) return false;
                avisar();
                return true;
            }
            // formulários não passam pelo método de cima
            @Override public void onPageStarted(WebView v, String u, Bitmap i) {
                if (Regras.liberado(u, sites) || u.equals("about:blank")) return;
                v.stopLoading();
                avisar();
                if (v.canGoBack()) v.goBack(); else finish();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onShowCustomView(View v, CustomViewCallback sair) {
                cheia = v;
                sairDaCheia = sair;
                moldura.addView(v, new ViewGroup.LayoutParams(-1, -1));
            }
            @Override public void onHideCustomView() {
                moldura.removeView(cheia);
                cheia = null;
            }
        });
        moldura.addView(web, new ViewGroup.LayoutParams(-1, -1));
        setContentView(moldura);
        web.loadUrl(url);
    }

    private void avisar() {
        Toast.makeText(this, "Este site não está liberado.", Toast.LENGTH_SHORT).show();
    }

    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
        if (falaPronta) fala.stop();
    }
    @Override protected void onDestroy() {
        super.onDestroy();
        if (web != null) { moldura.removeAllViews(); web.destroy(); }
        if (fala != null) fala.shutdown();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (cheia != null) sairDaCheia.onCustomViewHidden();
        else if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    /** O navegador de dentro dos apps não tem voz, então os jogos pedem para o app falar. */
    private final class Voz {
        @JavascriptInterface public void falar(String texto, float ritmo) {
            if (!falaPronta || texto == null || texto.length() > 500) return;
            fala.setSpeechRate(Math.max(0.5f, Math.min(1.5f, ritmo)));
            fala.speak(texto, TextToSpeech.QUEUE_FLUSH, null, "voz");
        }
        @JavascriptInterface public void parar() { if (falaPronta) fala.stop(); }
    }
}
