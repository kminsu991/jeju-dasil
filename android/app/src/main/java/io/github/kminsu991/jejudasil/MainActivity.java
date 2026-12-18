package io.github.kminsu991.jejudasil;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

// 배포된 제주다실 웹(Vercel)을 앱 화면으로 보여 줘요. 서버와 DB(Supabase)는 웹과 똑같이 써요.
public class MainActivity extends Activity {
    static final String HOME = "https://jeju-dasil.vercel.app/";
    static final String HOST = "jeju-dasil.vercel.app";
    WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.parseColor("#213740"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F3F4EF"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // 로그인 정보(localStorage)와 손님 모드 표시(sessionStorage)
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
                // 전화, 지도, 카카오톡 같은 다른 주소는 휴대폰의 다른 앱으로 열어요.
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
                catch (Exception e) { Toast.makeText(MainActivity.this, "열 수 있는 앱이 없어요", Toast.LENGTH_SHORT).show(); }
                return true;
            }
        });
        setContentView(web);
        if (saved != null) web.restoreState(saved); else web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
