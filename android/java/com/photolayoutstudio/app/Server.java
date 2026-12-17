package com.photolayoutstudio.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.util.Size;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Answers the page's requests on its own origin:
 *   /file/?p=...         an original photo or art file (HEIC is converted to JPEG)
 *   /thumb/?s=..&p=...   a small upright JPEG, cached on disk
 *   /user/<rel>          imported art in the app's library
 *   anything else        the app itself, from assets/www
 */
final class Server {
    final Context ctx;
    final File thumbDir;

    Server(Context c) {
        ctx = c;
        thumbDir = new File(c.getCacheDir(), "thumbs");
        thumbDir.mkdirs();
    }

    private static Map<String, String> headers(boolean cache) {
        Map<String, String> h = new HashMap<String, String>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Cache-Control", cache ? "max-age=86400" : "no-cache");
        return h;
    }

    private static WebResourceResponse ok(String mime, InputStream in, boolean cache) {
        boolean text = mime.startsWith("text/") || mime.contains("json") || mime.contains("javascript") || mime.contains("svg");
        return new WebResourceResponse(mime, text ? "utf-8" : null, 200, "OK", headers(cache), in);
    }

    private static WebResourceResponse status(int code, String msg) {
        return new WebResourceResponse("text/plain", "utf-8", code, msg, headers(false), new ByteArrayInputStream(msg.getBytes()));
    }

    WebResourceResponse handle(Uri u) {
        String path = u.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        try {
            if (path.startsWith("/file/")) return file(u.getQueryParameter("p"));
            if (path.startsWith("/thumb/")) {
                int s = 256;
                try { s = Integer.parseInt(u.getQueryParameter("s")); } catch (Exception ignored) { }
                return thumb(u.getQueryParameter("p"), Math.max(64, Math.min(1024, s)));
            }
            if (path.startsWith("/user/")) {
                File root = new File(ctx.getFilesDir(), "library").getCanonicalFile();
                File f = new File(root, Uri.decode(path.substring(6))).getCanonicalFile();
                if (!f.getPath().startsWith(root.getPath() + File.separator) || !f.isFile()) return status(404, "not found");
                return ok(Store.mimeFor(f.getName()), new FileInputStream(f), false);
            }
            String rel = Uri.decode(path.substring(1));
            if (rel.contains("..")) return status(403, "forbidden");
            InputStream in = ctx.getAssets().open("www/" + rel);
            return ok(Store.mimeFor(rel), in, false);
        } catch (IOException e) {
            return status(404, "not found");
        } catch (Exception e) {
            return status(500, String.valueOf(e.getMessage()));
        }
    }

    private WebResourceResponse file(String p) throws IOException {
        if (p == null) return status(400, "bad request");
        String name = Store.name(ctx, p);
        String e = Store.ext(name);
        String mime = Store.mimeFor(name);
        if (Store.isContent(p) && mime.equals("application/octet-stream")) {
            String t = ctx.getContentResolver().getType(Uri.parse(p));
            if (t != null) mime = t;
        }
        boolean heif = e.equals("heic") || e.equals("heif") || mime.contains("heic") || mime.contains("heif");
        if (heif) { // the WebView can't show HEIC: hand it over as an upright JPEG
            Bitmap b = Store.decode(ctx, p, 6000, false);
            byte[] jpg = Store.jpeg(b, 93);
            b.recycle();
            return ok("image/jpeg", new ByteArrayInputStream(jpg), false);
        }
        return ok(mime, Store.open(ctx, p), false);
    }

    private WebResourceResponse thumb(String p, int s) throws IOException {
        if (p == null) return status(400, "bad request");
        File cached = new File(thumbDir, Store.sha1(p + "|" + s) + ".jpg");
        if (cached.isFile() && cached.length() > 0) return ok("image/jpeg", new FileInputStream(cached), true);
        Bitmap b = null;
        if (Build.VERSION.SDK_INT >= 29 && Store.isContent(p)) {
            try { b = ctx.getContentResolver().loadThumbnail(Uri.parse(p), new Size(s, s), null); } catch (Exception ignored) { b = null; }
            if (b != null && Math.max(b.getWidth(), b.getHeight()) < s * 0.8) { b.recycle(); b = null; } // too small, decode it ourselves
        }
        if (b == null) b = Store.decode(ctx, p, s, true);
        byte[] jpg = Store.jpeg(b, 82);
        b.recycle();
        try {
            FileOutputStream o = new FileOutputStream(cached);
            try { o.write(jpg); } finally { o.close(); }
        } catch (IOException ignored) { }
        return ok("image/jpeg", new ByteArrayInputStream(jpg), true);
    }
}
