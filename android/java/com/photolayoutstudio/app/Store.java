package com.photolayoutstudio.app;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** File helpers shared by the request server and the bridge. A "path" is a content:// URI or a file inside the app's own folders. */
final class Store {
    private Store() { }

    static final Set<String> IMAGE_EXT = new HashSet<String>();
    static final Set<String> ART_EXT = new HashSet<String>();
    static {
        for (String e : new String[]{"jpg", "jpeg", "png", "webp", "gif", "bmp", "avif", "jfif", "heic", "heif"}) IMAGE_EXT.add(e);
        for (String e : new String[]{"png", "webp", "svg", "jpg", "jpeg"}) ART_EXT.add(e);
    }

    static String ext(String name) {
        if (name == null) return "";
        int q = name.lastIndexOf('.');
        return q < 0 ? "" : name.substring(q + 1).toLowerCase(Locale.US);
    }

    static String mimeFor(String name) {
        String e = ext(name);
        switch (e) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "gif": return "image/gif";
            case "bmp": return "image/bmp";
            case "avif": return "image/avif";
            case "jpg": case "jpeg": case "jfif": return "image/jpeg";
            case "heic": return "image/heic";
            case "heif": return "image/heif";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            case "ttf": return "font/ttf";
            case "pdf": return "application/pdf";
            case "zip": return "application/zip";
            case "csv": return "text/csv";
            case "txt": return "text/plain";
            case "plsproj": return "application/octet-stream";
            case "ico": return "image/x-icon";
            default: return "application/octet-stream";
        }
    }

    static boolean isContent(String p) { return p != null && p.startsWith("content://"); }

    /** Plain files are only served from the app's own folders (imported zips, art staging, the art library). */
    static File ownFile(Context c, String p) throws IOException {
        if (p.startsWith("file://")) p = Uri.parse(p).getPath();
        File f = new File(p).getCanonicalFile();
        String fp = f.getPath();
        File[] roots = new File[]{c.getFilesDir(), c.getCacheDir(), c.getExternalFilesDir(null), c.getExternalCacheDir()};
        for (File r : roots) {
            if (r == null) continue;
            String rp = r.getCanonicalPath();
            if (fp.equals(rp) || fp.startsWith(rp + File.separator)) return f;
        }
        throw new IOException("not an app file");
    }

    static InputStream open(Context c, String p) throws IOException {
        if (isContent(p)) {
            InputStream in = c.getContentResolver().openInputStream(Uri.parse(p));
            if (in == null) throw new IOException("can't open");
            return in;
        }
        return new FileInputStream(ownFile(c, p));
    }

    /** display name of a content URI, or the file name */
    static String name(Context c, String p) {
        if (!isContent(p)) return new File(p).getName();
        Cursor cur = null;
        try {
            cur = c.getContentResolver().query(Uri.parse(p), new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null);
            if (cur != null && cur.moveToFirst() && !cur.isNull(0)) return cur.getString(0);
        } catch (Exception ignored) {
        } finally { if (cur != null) cur.close(); }
        String last = Uri.parse(p).getLastPathSegment();
        if (last == null) return "file";
        int k = Math.max(last.lastIndexOf('/'), last.lastIndexOf(':'));
        return k >= 0 ? last.substring(k + 1) : last;
    }

    /** [size, lastModified] of a content URI or file (-1 when unknown) */
    static long[] stat(Context c, String p) {
        if (!isContent(p)) {
            try { File f = ownFile(c, p); return new long[]{f.length(), f.lastModified()}; } catch (IOException e) { return new long[]{-1, 0}; }
        }
        long size = -1, mtime = 0;
        Cursor cur = null;
        try {
            cur = c.getContentResolver().query(Uri.parse(p), null, null, null, null);
            if (cur != null && cur.moveToFirst()) {
                int si = cur.getColumnIndex(OpenableColumns.SIZE);
                if (si >= 0 && !cur.isNull(si)) size = cur.getLong(si);
                int mi = cur.getColumnIndex(DocumentsContract.Document.COLUMN_LAST_MODIFIED);
                if (mi >= 0 && !cur.isNull(mi)) mtime = cur.getLong(mi);
                if (mtime == 0) {
                    int di = cur.getColumnIndex("date_modified"); // MediaStore, seconds
                    if (di >= 0 && !cur.isNull(di)) mtime = cur.getLong(di) * 1000L;
                }
            }
        } catch (Exception ignored) {
        } finally { if (cur != null) cur.close(); }
        return new long[]{size, mtime};
    }

    static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] b = new byte[65536];
        int n;
        try { while ((n = in.read(b)) > 0) bo.write(b, 0, n); } finally { in.close(); }
        return bo.toByteArray();
    }

    static String readText(Context c, String p) throws IOException { return new String(readAll(open(c, p)), "UTF-8"); }

    static long copy(InputStream in, OutputStream out) throws IOException {
        byte[] b = new byte[131072];
        long t = 0;
        int n;
        try { while ((n = in.read(b)) > 0) { out.write(b, 0, n); t += n; } } finally { in.close(); out.close(); }
        return t;
    }

    static OutputStream create(Context c, String p) throws IOException {
        if (isContent(p)) {
            OutputStream o = c.getContentResolver().openOutputStream(Uri.parse(p), "wt");
            if (o == null) throw new IOException("can't write");
            return o;
        }
        File f = ownFile(c, p);
        File d = f.getParentFile();
        if (d != null) d.mkdirs();
        return new FileOutputStream(f);
    }

    static void writeText(File f, String text) throws IOException {
        File d = f.getParentFile();
        if (d != null) d.mkdirs();
        File tmp = new File(f.getPath() + ".tmp");
        FileOutputStream o = new FileOutputStream(tmp);
        try { o.write(text.getBytes("UTF-8")); } finally { o.close(); }
        if (!tmp.renameTo(f)) { f.delete(); tmp.renameTo(f); }
    }

    static String fileText(File f) {
        try { return new String(readAll(new FileInputStream(f)), "UTF-8"); } catch (IOException e) { return null; }
    }

    static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }

    // ------------------------------------------------------------ EXIF
    static long exifDate(Context c, String p) { return exifDate(c, p, name(c, p)); }

    static long exifDate(Context c, String p, String name) {
        String e = ext(name);
        if (isContent(p)) e = e.length() > 0 ? e : "jpg";
        if (!(e.equals("jpg") || e.equals("jpeg") || e.equals("jfif") || e.equals("heic") || e.equals("heif"))) return 0;
        InputStream in = null;
        try {
            in = open(c, p);
            ExifInterface x = new ExifInterface(in);
            String dt = x.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
            if (dt == null || dt.trim().isEmpty()) dt = x.getAttribute(ExifInterface.TAG_DATETIME);
            if (dt == null) return 0;
            Date d = new SimpleDateFormat("yyyy:MM:dd HH:mm:ss", Locale.US).parse(dt.trim());
            return d == null ? 0 : d.getTime();
        } catch (Exception ex) {
            return 0;
        } finally { try { if (in != null) in.close(); } catch (IOException ignored) { } }
    }

    static int orientation(Context c, String p) {
        InputStream in = null;
        try {
            in = open(c, p);
            return new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
        } catch (Exception e) {
            return ExifInterface.ORIENTATION_NORMAL;
        } finally { try { if (in != null) in.close(); } catch (IOException ignored) { } }
    }

    static Bitmap orient(Bitmap b, int o) {
        Matrix m = new Matrix();
        switch (o) {
            case ExifInterface.ORIENTATION_FLIP_HORIZONTAL: m.setScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_180: m.setRotate(180); break;
            case ExifInterface.ORIENTATION_FLIP_VERTICAL: m.setRotate(180); m.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_TRANSPOSE: m.setRotate(90); m.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_90: m.setRotate(90); break;
            case ExifInterface.ORIENTATION_TRANSVERSE: m.setRotate(-90); m.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_270: m.setRotate(-90); break;
            default: return b;
        }
        Bitmap r = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        if (r != b) b.recycle();
        return r;
    }

    /** Decode an image no larger than maxSide (power-of-two sampling, then an exact scale), upright. */
    static Bitmap decode(Context c, String p, int maxSide, boolean exact) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        InputStream in = open(c, p);
        try { BitmapFactory.decodeStream(in, null, o); } finally { in.close(); }
        if (o.outWidth <= 0 || o.outHeight <= 0) throw new IOException("not an image");
        int sample = 1;
        while (Math.max(o.outWidth, o.outHeight) / (sample * 2) >= maxSide) sample *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = sample;
        in = open(c, p);
        Bitmap b;
        try { b = BitmapFactory.decodeStream(in, null, o2); } finally { in.close(); }
        if (b == null) throw new IOException("can't decode");
        if (exact) {
            float k = Math.min(1f, (float) maxSide / Math.max(b.getWidth(), b.getHeight()));
            if (k < 0.999f) {
                Bitmap s = Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * k)), Math.max(1, Math.round(b.getHeight() * k)), true);
                if (s != b) b.recycle();
                b = s;
            }
        }
        return orient(b, orientation(c, p));
    }

    static byte[] jpeg(Bitmap b, int q) {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, q, bo);
        return bo.toByteArray();
    }

    static String sha1(byte[] data, int len) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            md.update(data, 0, len);
            byte[] d = md.digest();
            StringBuilder sb = new StringBuilder();
            for (byte x : d) sb.append(String.format(Locale.US, "%02x", x & 0xff));
            return sb.toString();
        } catch (Exception e) { return "0"; }
    }

    static String sha1(String s) {
        try { byte[] b = s.getBytes("UTF-8"); return sha1(b, b.length); } catch (Exception e) { return Integer.toHexString(s.hashCode()); }
    }

    static String safeName(String n) {
        String s = n.replaceAll("[<>:\"/\\\\|?*\\x00-\\x1f]", "_").trim();
        return s.isEmpty() ? "_" : s;
    }

    static ContentResolver cr(Context c) { return c.getContentResolver(); }
}
