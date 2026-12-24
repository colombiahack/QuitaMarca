package io.github.colombiahack.quitamarca;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;

/** Muestra index.html (incluido en el APK) y añade lo que una web no puede: guardar en la galería. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net"; // dominio reservado para contenido local
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int PICK_FILE = 1;

    private WebView web;
    private ValueCallback<Uri[]> picker;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // guarda «Mi marca»
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new LocalClient());
        web.setWebChromeClient(new Chooser());
        web.addJavascriptInterface(new Gallery(), "QuitaMarcaApp");
        setContentView(web);
        web.loadUrl(HOME);
    }

    /** Todo sale de los archivos del APK; cualquier otra dirección se rechaza. */
    private class LocalClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            String scheme = u.getScheme();
            if (!"https".equals(scheme) && !"http".equals(scheme)) return null; // blob: y data: los resuelve el WebView
            String path = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
            if (HOST.equals(u.getHost())) {
                try {
                    InputStream in = getAssets().open(path);
                    String type = path.endsWith(".html") ? "text/html" : path.endsWith(".png") ? "image/png" : path.endsWith(".js") ? "text/javascript" : "application/json";
                    return new WebResourceResponse(type, path.endsWith(".png") ? null : "utf-8", in);
                } catch (IOException e) { /* no existe: 404 */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return !url.startsWith("https://" + HOST + "/");
        }
    }

    private class Chooser extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (picker != null) picker.onReceiveValue(null);
            picker = cb;
            ArrayList<String> types = new ArrayList<String>();
            for (String t : params.getAcceptTypes()) if (t != null && t.contains("/")) types.add(t.trim());
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(types.size() == 1 ? types.get(0) : "*/*");
            if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
            try {
                startActivityForResult(i, PICK_FILE);
            } catch (RuntimeException e) {
                picker = null;
                Toast.makeText(MainActivity.this, "No hay una app para elegir archivos.", Toast.LENGTH_LONG).show();
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK_FILE || picker == null) return;
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        picker.onReceiveValue(u == null ? null : new Uri[] { u });
        picker = null;
    }

    /** Funciones que usa index.html. El archivo llega por partes para no llenar la memoria. */
    private class Gallery {
        private Uri uri, last;
        private String lastType;
        private OutputStream out;

        @JavascriptInterface
        public synchronized boolean begin(String name, String type) {
            cancel();
            boolean video = type.startsWith("video/");
            ContentValues v = new ContentValues();
            v.put("_display_name", name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_"));
            v.put("mime_type", type);
            v.put("relative_path", video ? "Movies/QuitaMarca" : "Pictures/QuitaMarca");
            v.put("is_pending", 1);
            try {
                uri = getContentResolver().insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                        : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                out = uri == null ? null : getContentResolver().openOutputStream(uri);
                lastType = type;
            } catch (Exception e) { out = null; }
            if (out == null) { cancel(); return false; }
            return true;
        }

        @JavascriptInterface
        public synchronized boolean write(String base64) {
            if (out == null) return false;
            try { out.write(Base64.decode(base64, Base64.DEFAULT)); return true; }
            catch (Exception e) { cancel(); return false; }
        }

        @JavascriptInterface
        public synchronized boolean end() {
            if (out == null) return false;
            try {
                out.close(); out = null;
                ContentValues v = new ContentValues();
                v.put("is_pending", 0); // desde aquí lo ve la galería
                getContentResolver().update(uri, v, null, null);
                last = uri; uri = null;
                return true;
            } catch (Exception e) { cancel(); return false; }
        }

        /** Borra un archivo a medio escribir. */
        @JavascriptInterface
        public synchronized void cancel() {
            try { if (out != null) out.close(); } catch (IOException e) { /* se borra igual */ }
            try { if (uri != null) getContentResolver().delete(uri, null, null); } catch (Exception e) { /* nada que borrar */ }
            out = null; uri = null;
        }

        /** Comparte lo último que se guardó. */
        @JavascriptInterface
        public synchronized void share() {
            if (last == null) return;
            final Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(lastType);
            i.putExtra(Intent.EXTRA_STREAM, last);
            i.setClipData(ClipData.newRawUri(null, last));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            runOnUiThread(new Runnable() {
                @Override public void run() { startActivity(Intent.createChooser(i, "Compartir")); }
            });
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    /** Atrás deja la app en segundo plano, para no perder la edición. */
    @Override public void onBackPressed() { moveTaskToBack(true); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
