package com.photolayoutstudio.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipInputStream;

/**
 * Stands in for the desktop app's main process. The page calls PLSNative.call(id, method, argsJson);
 * the work runs off the UI thread and the answer is fetched with PLSNative.take(id) once __plsDone(id) fires.
 */
public class Bridge {
    final MainActivity act;
    final WebView web;
    final ExecutorService pool = Executors.newFixedThreadPool(3);
    final ConcurrentHashMap<String, String> results = new ConcurrentHashMap<String, String>();
    final Map<Integer, ResultCb> waiting = new HashMap<Integer, ResultCb>();
    final AtomicInteger seq = new AtomicInteger(4100);

    interface ResultCb { void got(int code, Intent data); }

    Bridge(MainActivity a, WebView w) { act = a; web = w; }

    // ------------------------------------------------------------------ plumbing
    @JavascriptInterface
    public void call(final String id, final String method, final String args) {
        pool.execute(new Runnable() {
            @Override public void run() {
                try {
                    JSONArray a = args == null || args.isEmpty() ? new JSONArray() : new JSONArray(args);
                    dispatch(id, method, a);
                } catch (Throwable t) {
                    fail(id, t.getMessage() == null ? t.toString() : t.getMessage());
                }
            }
        });
    }

    @JavascriptInterface
    public String take(String id) {
        String r = results.remove(id);
        return r == null ? "{\"error\":\"No answer from the app.\"}" : r;
    }

    File blobDir() { File d = new File(act.getCacheDir(), "blobs"); d.mkdirs(); return d; }

    @JavascriptInterface
    public String blobBegin() {
        String t = "b" + seq.incrementAndGet() + "_" + System.nanoTime();
        try { new FileOutputStream(new File(blobDir(), t)).close(); } catch (IOException ignored) { }
        return t;
    }

    @JavascriptInterface
    public boolean blobAppend(String token, String b64) {
        if (token == null || !token.matches("[A-Za-z0-9_]+")) return false;
        try {
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            FileOutputStream o = new FileOutputStream(new File(blobDir(), token), true);
            try { o.write(data); } finally { o.close(); }
            return true;
        } catch (Exception e) { return false; }
    }

    File blob(String token) throws IOException {
        if (token == null || !token.matches("[A-Za-z0-9_]+")) throw new IOException("bad data");
        File f = new File(blobDir(), token);
        if (!f.isFile()) throw new IOException("data was lost");
        return f;
    }

    void done(String id, Object value) {
        try {
            JSONObject o = new JSONObject();
            o.put("value", value == null ? JSONObject.NULL : value);
            results.put(id, o.toString());
        } catch (JSONException e) { results.put(id, "{\"value\":null}"); }
        js("window.__plsDone && window.__plsDone('" + id + "')");
    }

    void fail(String id, String msg) {
        try { results.put(id, new JSONObject().put("error", msg == null ? "failed" : msg).toString()); }
        catch (JSONException e) { results.put(id, "{\"error\":\"failed\"}"); }
        js("window.__plsDone && window.__plsDone('" + id + "')");
    }

    void event(String name, JSONObject data) {
        js("window.__plsEvent && window.__plsEvent('" + name + "', " + data.toString() + ")");
    }

    void js(final String code) {
        web.post(new Runnable() { @Override public void run() { if (act.web != null) act.web.evaluateJavascript(code, null); } });
    }

    void pick(final Intent i, final ResultCb cb) {
        act.runOnUiThread(new Runnable() {
            @Override public void run() {
                int rc = seq.incrementAndGet() & 0xffff;
                synchronized (waiting) { waiting.put(rc, cb); }
                try { act.startActivityForResult(i, rc); }
                catch (Exception e) {
                    synchronized (waiting) { waiting.remove(rc); }
                    cb.got(Activity.RESULT_CANCELED, null);
                }
            }
        });
    }

    void onActivityResult(int rc, final int code, final Intent data) {
        final ResultCb cb;
        synchronized (waiting) { cb = waiting.remove(rc); }
        if (cb == null) return;
        pool.execute(new Runnable() { @Override public void run() { cb.got(code, data); } });
    }

    ContentResolver cr() { return act.getContentResolver(); }

    void persist(Uri u, boolean write) {
        int f = Intent.FLAG_GRANT_READ_URI_PERMISSION | (write ? Intent.FLAG_GRANT_WRITE_URI_PERMISSION : 0);
        try { cr().takePersistableUriPermission(u, f); }
        catch (Exception e) { try { cr().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception ignored) { } }
    }

    static List<Uri> uris(Intent data) {
        List<Uri> out = new ArrayList<Uri>();
        if (data == null) return out;
        ClipData cd = data.getClipData();
        if (cd != null) for (int i = 0; i < cd.getItemCount(); i++) { Uri u = cd.getItemAt(i).getUri(); if (u != null) out.add(u); }
        else if (data.getData() != null) out.add(data.getData());
        return out;
    }

    Intent openDoc(String[] types, boolean multiple) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(types.length == 1 ? types[0] : "*/*");
        if (types.length > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types);
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        return i;
    }

    Intent openTree() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        return i;
    }

    Intent createDoc(String name, String mime) {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(mime);
        i.putExtra(Intent.EXTRA_TITLE, name);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        return i;
    }

    static String str(JSONArray a, int i) { return a.isNull(i) ? null : a.optString(i, null); }

    // ------------------------------------------------------------------ methods
    void dispatch(final String id, String m, final JSONArray a) throws Exception {
        switch (m) {
            case "appVersion":
                done(id, act.getPackageManager().getPackageInfo(act.getPackageName(), 0).versionName);
                return;
            case "pickFolder":
            case "pickExportFolder":
                pick(openTree(), new ResultCb() { public void got(int code, Intent d) {
                    if (code != Activity.RESULT_OK || d == null || d.getData() == null) { done(id, null); return; }
                    persist(d.getData(), true);
                    done(id, d.getData().toString());
                } });
                return;
            case "scanFolder": {
                List<Job> jobs = new ArrayList<Job>();
                String dir = str(a, 0);
                boolean rec = a.optBoolean(1, true);
                if (Store.isContent(dir)) {
                    Uri tree = Uri.parse(dir);
                    walkTree(tree, DocumentsContract.getTreeDocumentId(tree), rec, 0, jobs);
                } else walkFiles(Store.ownFile(act, dir), rec, 0, jobs);
                done(id, runJobs(jobs));
                return;
            }
            case "pickPhotos":
                pick(openDoc(new String[]{"image/*"}, true), new ResultCb() { public void got(int code, Intent d) {
                    JSONArray out = new JSONArray();
                    if (code == Activity.RESULT_OK) for (Uri u : uris(d)) { persist(u, false); try { out.put(info(u.toString(), null, -1, 0, null)); } catch (Exception ignored) { } }
                    done(id, out);
                } });
                return;
            case "photoInfo": {
                JSONArray files = a.optJSONArray(0), out = new JSONArray();
                if (files != null) for (int i = 0; i < files.length(); i++) { try { out.put(info(files.getString(i), null, -1, 0, null)); } catch (Exception ignored) { } }
                done(id, out);
                return;
            }
            case "pickImage":
                pick(openDoc(new String[]{"image/*"}, false), new ResultCb() { public void got(int code, Intent d) {
                    List<Uri> us = code == Activity.RESULT_OK ? uris(d) : new ArrayList<Uri>();
                    if (us.isEmpty()) { done(id, null); return; }
                    persist(us.get(0), false);
                    done(id, us.get(0).toString());
                } });
                return;
            case "pickZip":
                pick(openDoc(new String[]{"application/zip", "application/x-zip-compressed", "application/x-zip", "application/octet-stream"}, true), new ResultCb() { public void got(int code, Intent d) {
                    JSONArray out = new JSONArray();
                    if (code == Activity.RESULT_OK) for (Uri u : uris(d)) out.put(u.toString());
                    done(id, out);
                } });
                return;
            case "importZip":
                try { done(id, importZip(str(a, 0))); }
                catch (Exception e) { done(id, new JSONObject().put("error", e.getMessage() == null ? "Couldn't read that zip." : e.getMessage())); }
                return;
            case "photoFp": {
                JSONArray files = a.optJSONArray(0);
                JSONObject out = new JSONObject();
                if (files != null) for (int i = 0; i < files.length(); i++) {
                    String f = files.getString(i);
                    try { out.put(f, fingerprint(f)); } catch (Exception e) { out.put(f, JSONObject.NULL); }
                }
                done(id, out);
                return;
            }
            // ---- imported art
            case "artPick":
                if ("folder".equals(str(a, 0))) {
                    pick(openTree(), new ResultCb() { public void got(int code, Intent d) {
                        JSONArray out = new JSONArray();
                        if (code == Activity.RESULT_OK && d != null && d.getData() != null) { persist(d.getData(), false); out.put(d.getData().toString()); }
                        done(id, out);
                    } });
                } else {
                    pick(openDoc(new String[]{"image/*", "application/zip", "application/x-zip-compressed", "application/octet-stream"}, true), new ResultCb() { public void got(int code, Intent d) {
                        JSONArray out = new JSONArray();
                        if (code == Activity.RESULT_OK) for (Uri u : uris(d)) out.put(u.toString());
                        done(id, out);
                    } });
                }
                return;
            case "artScan":
                done(id, Art.scan(act, a.optJSONArray(0)));
                return;
            case "artManifestRead": {
                String t = Store.fileText(new File(libRoot(), "manifest.json"));
                done(id, t == null ? new JSONObject().put("stickers", new JSONArray()).put("backgrounds", new JSONArray()) : new JSONObject(t));
                return;
            }
            case "artManifestWrite":
                Store.writeText(new File(libRoot(), "manifest.json"), a.get(0).toString());
                done(id, true);
                return;
            case "artSave": {
                File target = libPath(str(a, 0));
                File src = blob(str(a, 1));
                target.getParentFile().mkdirs();
                if (!src.renameTo(target)) { Store.copy(new FileInputStream(src), new FileOutputStream(target)); src.delete(); }
                done(id, true);
                return;
            }
            case "artDelete": {
                JSONArray rels = a.optJSONArray(0);
                if (rels != null) for (int i = 0; i < rels.length(); i++) { try { libPath(rels.getString(i)).delete(); } catch (Exception ignored) { } }
                done(id, true);
                return;
            }
            case "artDone":
                Store.deleteTree(Art.staging(act));
                done(id, true);
                return;
            // ---- projects, export, text files
            case "saveProject": saveProject(id, str(a, 0), str(a, 1), a.optBoolean(2, false), str(a, 3)); return;
            case "openProject":
                pick(openDoc(new String[]{"*/*"}, false), new ResultCb() { public void got(int code, Intent d) {
                    List<Uri> us = code == Activity.RESULT_OK ? uris(d) : new ArrayList<Uri>();
                    if (us.isEmpty()) { done(id, null); return; }
                    Uri u = us.get(0);
                    persist(u, true);
                    try { done(id, new JSONObject().put("path", u.toString()).put("json", Store.readText(act, u.toString()))); }
                    catch (Exception e) { fail(id, "Couldn't read that file."); }
                } });
                return;
            case "writeFile": {
                Uri tree = Uri.parse(str(a, 0));
                String name = Store.safeName(str(a, 1));
                Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
                Uri doc = DocumentsContract.createDocument(cr(), parent, Store.mimeFor(name), name);
                if (doc == null) throw new IOException("Couldn't create " + name + " in that folder.");
                File src = blob(str(a, 2));
                Store.copy(new FileInputStream(src), cr().openOutputStream(doc, "wt"));
                src.delete();
                done(id, doc.toString());
                return;
            }
            case "saveDialog": {
                JSONObject o = a.optJSONObject(0);
                String def = o == null ? "Untitled" : o.optString("defaultPath", "Untitled");
                String name = def.substring(Math.max(def.lastIndexOf('/'), def.lastIndexOf('\\')) + 1);
                pick(createDoc(name, Store.mimeFor(name)), new ResultCb() { public void got(int code, Intent d) {
                    if (code != Activity.RESULT_OK || d == null || d.getData() == null) { done(id, null); return; }
                    persist(d.getData(), true);
                    done(id, d.getData().toString());
                } });
                return;
            }
            case "writePath": {
                String p = str(a, 0);
                File src = blob(str(a, 1));
                Store.copy(new FileInputStream(src), Store.create(act, p));
                src.delete();
                done(id, p);
                return;
            }
            case "pickText":
                pick(openDoc(new String[]{"*/*"}, false), new ResultCb() { public void got(int code, Intent d) {
                    List<Uri> us = code == Activity.RESULT_OK ? uris(d) : new ArrayList<Uri>();
                    if (us.isEmpty()) { done(id, null); return; }
                    try { done(id, new JSONObject().put("path", us.get(0).toString()).put("text", Store.readText(act, us.get(0).toString()))); }
                    catch (Exception e) { fail(id, "Couldn't read that file."); }
                } });
                return;
            case "showItem":
            case "openPath":
                view(str(a, 0));
                done(id, true);
                return;
            case "shareFile":
                share(str(a, 0));
                done(id, true);
                return;
            case "setsRead": {
                String t = Store.fileText(new File(act.getFilesDir(), "calendar-sets.json"));
                done(id, t == null ? new JSONArray() : new JSONArray(t));
                return;
            }
            case "setsWrite":
                Store.writeText(new File(act.getFilesDir(), "calendar-sets.json"), a.get(0).toString());
                done(id, true);
                return;
            case "fileExists": {
                String p = str(a, 0);
                boolean ok;
                try { InputStream in = Store.open(act, p); in.close(); ok = true; } catch (Exception e) { ok = false; }
                done(id, ok);
                return;
            }
            default:
                fail(id, "Not available on Android: " + m);
        }
    }

    // ------------------------------------------------------------------ photos
    static final String[] DOC_COLS = {
        DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME,
        DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE, DocumentsContract.Document.COLUMN_LAST_MODIFIED,
    };

    /** a photo's library entry: {path, name, size, mtime, taken, source} */
    JSONObject info(String path, String name, long size, long mtime, Long googleTaken) throws JSONException {
        if (name == null) name = Store.name(act, path);
        if (size < 0 || mtime == 0) { long[] st = Store.stat(act, path); if (size < 0) size = st[0]; if (mtime == 0) mtime = st[1]; }
        if (mtime == 0) mtime = System.currentTimeMillis();
        long taken = Store.exifDate(act, path, name);
        String source = "camera";
        if (taken == 0 && googleTaken != null && googleTaken > 0) { taken = googleTaken; source = "google"; }
        if (taken == 0) { taken = mtime; source = "file"; }
        return new JSONObject().put("path", path).put("name", name).put("size", Math.max(0, size)).put("mtime", mtime).put("taken", taken).put("source", source);
    }

    /** one photo found while scanning; its date is read later, several at a time */
    static final class Job {
        final String path, name; final long size, mtime; final Uri tree; final String jsonDoc; final File jsonFile;
        Job(String path, String name, long size, long mtime, Uri tree, String jsonDoc, File jsonFile) {
            this.path = path; this.name = name; this.size = size; this.mtime = mtime; this.tree = tree; this.jsonDoc = jsonDoc; this.jsonFile = jsonFile;
        }
    }

    JSONArray runJobs(final List<Job> jobs) throws Exception {
        final JSONObject[] res = new JSONObject[jobs.size()];
        ExecutorService ex = Executors.newFixedThreadPool(4);
        try {
            List<java.util.concurrent.Future<?>> fs = new ArrayList<java.util.concurrent.Future<?>>();
            for (int i = 0; i < jobs.size(); i++) {
                final int k = i;
                fs.add(ex.submit(new Runnable() { @Override public void run() {
                    Job j = jobs.get(k);
                    try { res[k] = info(j.path, j.name, j.size, j.mtime, googleTaken(j)); } catch (Exception ignored) { }
                } }));
            }
            for (java.util.concurrent.Future<?> f : fs) { try { f.get(); } catch (Exception ignored) { } }
        } finally { ex.shutdown(); }
        JSONArray out = new JSONArray();
        for (JSONObject o : res) if (o != null) out.put(o);
        return out;
    }

    Long googleTaken(Job j) {
        String text = null;
        try {
            if (j.jsonDoc != null) text = Store.readText(act, DocumentsContract.buildDocumentUriUsingTree(j.tree, j.jsonDoc).toString());
            else if (j.jsonFile != null) text = Store.fileText(j.jsonFile);
            if (text == null) return null;
            JSONObject t = new JSONObject(text).optJSONObject("photoTakenTime");
            if (t != null) { long s = Long.parseLong(t.optString("timestamp", "0")); if (s > 0) return s * 1000L; }
        } catch (Exception ignored) { }
        return null;
    }

    /** Google Takeout writes the date taken into a JSON file next to each photo */
    static String jsonFor(String name, Map<String, String> json) {
        if (json.isEmpty()) return null;
        String[] exact = {name + ".json", name + ".supplemental-metadata.json"};
        for (String n : exact) if (json.containsKey(n)) return json.get(n);
        String pre = name.length() > 40 ? name.substring(0, 40) : name;
        for (Map.Entry<String, String> e : json.entrySet()) if (e.getKey().startsWith(pre)) return e.getValue();
        return null;
    }

    void walkTree(Uri tree, String docId, boolean rec, int depth, List<Job> out) {
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId);
        List<String[]> rows = new ArrayList<String[]>();
        Map<String, String> json = new HashMap<String, String>();
        Cursor c = null;
        try {
            c = cr().query(kids, DOC_COLS, null, null, null);
            while (c != null && c.moveToNext()) {
                String did = c.getString(0), nm = c.getString(1), mime = c.getString(2);
                long size = c.isNull(3) ? -1 : c.getLong(3), mt = c.isNull(4) ? 0 : c.getLong(4);
                if (nm == null || nm.startsWith(".")) continue;
                rows.add(new String[]{did, nm, mime == null ? "" : mime, String.valueOf(size), String.valueOf(mt)});
                if (nm.toLowerCase().endsWith(".json")) json.put(nm, did);
            }
        } catch (Exception ignored) {
        } finally { if (c != null) c.close(); }
        for (String[] r : rows) {
            if (out.size() > 20000) return;
            if (DocumentsContract.Document.MIME_TYPE_DIR.equals(r[2])) {
                if (rec && depth < 12) walkTree(tree, r[0], rec, depth + 1, out);
            } else if (Store.IMAGE_EXT.contains(Store.ext(r[1]))) {
                String path = DocumentsContract.buildDocumentUriUsingTree(tree, r[0]).toString();
                out.add(new Job(path, r[1], Long.parseLong(r[3]), Long.parseLong(r[4]), tree, jsonFor(r[1], json), null));
            }
        }
    }

    void walkFiles(File dir, boolean rec, int depth, List<Job> out) {
        File[] kids = dir.listFiles();
        if (kids == null) return;
        for (File f : kids) {
            if (out.size() > 20000) return;
            String nm = f.getName();
            if (nm.startsWith(".")) continue;
            if (f.isDirectory()) { if (rec && depth < 12) walkFiles(f, rec, depth + 1, out); }
            else if (Store.IMAGE_EXT.contains(Store.ext(nm))) {
                File jf = null;
                for (String jn : new String[]{nm + ".json", nm + ".supplemental-metadata.json"}) { File t = new File(dir, jn); if (t.isFile()) { jf = t; break; } }
                out.add(new Job(f.getAbsolutePath(), nm, f.length(), f.lastModified(), null, null, jf));
            }
        }
    }

    String fingerprint(String p) throws IOException {
        InputStream in = Store.open(act, p);
        byte[] buf = new byte[65536];
        int n = 0, r;
        long total = 0;
        try {
            while (n < buf.length && (r = in.read(buf, n, buf.length - n)) > 0) n += r;
            total = n;
            long[] st = Store.stat(act, p);
            if (st[0] >= 0) total = st[0];
            else { byte[] skip = new byte[65536]; while ((r = in.read(skip)) > 0) total += r; }
        } finally { in.close(); }
        return Store.sha1(buf, n).substring(0, 20) + ":" + total;
    }

    // ------------------------------------------------------------------ photo zips
    JSONObject importZip(String p) throws Exception {
        String zname = Store.name(act, p);
        String base = Store.safeName(zname.replaceAll("(?i)\\.zip$", ""));
        if (base.equals("_")) base = "Photos";
        File dest = new File(act.getExternalFilesDir(Environment.DIRECTORY_PICTURES), "imports/" + base);
        dest.mkdirs();
        String destRoot = dest.getCanonicalPath() + File.separator;
        int photos = 0, skipped = 0, done = 0;
        ParcelFileDescriptor pfd = null;
        ZipFile zf = null;
        try {
            if (Store.isContent(p)) {
                pfd = cr().openFileDescriptor(Uri.parse(p), "r");
                zf = new ZipFile(new File("/proc/self/fd/" + pfd.getFd()));
            } else zf = new ZipFile(Store.ownFile(act, p));
        } catch (Exception e) { zf = null; }

        if (zf != null) {
            try {
                List<ZipEntry> keep = new ArrayList<ZipEntry>();
                Enumeration<? extends ZipEntry> en = zf.entries();
                while (en.hasMoreElements()) {
                    ZipEntry e = en.nextElement();
                    if (e.isDirectory()) continue;
                    String ex = Store.ext(e.getName());
                    if (Store.IMAGE_EXT.contains(ex) || ex.equals("json")) keep.add(e);
                }
                Set<String> firsts = new HashSet<String>();
                boolean allNested = true;
                for (ZipEntry e : keep) { String n = e.getName().replace('\\', '/'); int k = n.indexOf('/'); if (k < 0) allNested = false; else firsts.add(n.substring(0, k)); }
                int strip = allNested && firsts.size() == 1 ? firsts.iterator().next().length() + 1 : 0;
                for (ZipEntry e : keep) if (Store.IMAGE_EXT.contains(Store.ext(e.getName()))) photos++;
                if (photos == 0) throw new IOException("No photos were found in that zip.");
                for (ZipEntry e : keep) {
                    String rel = safeRel(e.getName().replace('\\', '/').substring(Math.min(strip, e.getName().length())));
                    done++;
                    if (rel == null) continue;
                    File t = new File(dest, rel);
                    if (!t.getCanonicalPath().startsWith(destRoot)) continue;
                    if (t.isFile() && e.getSize() >= 0 && t.length() == e.getSize()) { skipped++; continue; }
                    t.getParentFile().mkdirs();
                    Store.copy(zf.getInputStream(e), new FileOutputStream(t));
                    if (done % 5 == 0) event("zip-progress", new JSONObject().put("done", done).put("total", keep.size()));
                }
                event("zip-progress", new JSONObject().put("done", keep.size()).put("total", keep.size()));
            } finally { zf.close(); if (pfd != null) pfd.close(); }
        } else { // streaming fallback: one pass, no folder stripping
            ZipInputStream zin = new ZipInputStream(Store.open(act, p));
            try {
                ZipEntry e;
                while ((e = zin.getNextEntry()) != null) {
                    if (e.isDirectory()) continue;
                    String ex = Store.ext(e.getName());
                    if (!(Store.IMAGE_EXT.contains(ex) || ex.equals("json"))) continue;
                    String rel = safeRel(e.getName());
                    if (rel == null) continue;
                    File t = new File(dest, rel);
                    if (!t.getCanonicalPath().startsWith(destRoot)) continue;
                    t.getParentFile().mkdirs();
                    OutputStream o = new FileOutputStream(t);
                    byte[] b = new byte[131072];
                    int n;
                    try { while ((n = zin.read(b)) > 0) o.write(b, 0, n); } finally { o.close(); }
                    if (Store.IMAGE_EXT.contains(ex)) photos++;
                    if (++done % 5 == 0) event("zip-progress", new JSONObject().put("done", done).put("total", done + 1));
                }
            } finally { zin.close(); }
            if (photos == 0) throw new IOException("No photos were found in that zip.");
        }
        return new JSONObject().put("dir", dest.getAbsolutePath()).put("photos", photos).put("skipped", skipped);
    }

    static String safeRel(String name) {
        StringBuilder sb = new StringBuilder();
        for (String s : name.split("/")) {
            if (s.isEmpty() || s.equals(".") || s.equals("..")) continue;
            String c = s.replaceAll("[<>:\"|?*\\x00-\\x1f]", "_").replaceAll("[. ]+$", "");
            if (c.isEmpty()) c = "_";
            if (sb.length() > 0) sb.append('/');
            sb.append(c);
        }
        return sb.length() == 0 ? null : sb.toString();
    }

    // ------------------------------------------------------------------ art library
    File libRoot() { File f = new File(act.getFilesDir(), "library"); f.mkdirs(); return f; }

    File libPath(String rel) throws IOException {
        if (rel == null || !rel.matches("(stickers|backgrounds|thumbs)/[^/\\\\]+")) throw new IOException("bad path");
        File f = new File(libRoot(), rel).getCanonicalFile();
        if (!f.getPath().startsWith(libRoot().getCanonicalPath() + File.separator)) throw new IOException("bad path");
        return f;
    }

    // ------------------------------------------------------------------ projects
    void saveProject(final String id, final String json, String current, boolean saveAs, String suggested) {
        if (current != null && !saveAs && Store.isContent(current)) {
            try {
                OutputStream o = Store.create(act, current);
                try { o.write(json.getBytes("UTF-8")); } finally { o.close(); }
                done(id, current);
                return;
            } catch (Exception ignored) { /* the file moved or permission was lost: ask where to save */ }
        }
        String safe = Store.safeName(suggested == null || suggested.trim().isEmpty() ? "My Layout" : suggested);
        String name = (saveAs && current != null ? safe + " copy" : safe) + ".plsproj";
        pick(createDoc(name, "application/octet-stream"), new ResultCb() { public void got(int code, Intent d) {
            if (code != Activity.RESULT_OK || d == null || d.getData() == null) { done(id, null); return; }
            Uri u = d.getData();
            persist(u, true);
            try {
                OutputStream o = cr().openOutputStream(u, "wt");
                try { o.write(json.getBytes("UTF-8")); } finally { o.close(); }
                done(id, u.toString());
            } catch (Exception e) { fail(id, "Couldn't save there."); }
        } });
    }

    // ------------------------------------------------------------------ hand files to other apps
    String mimeOf(Uri u, String name) {
        String t = null;
        try { t = cr().getType(u); } catch (Exception ignored) { }
        return t != null ? t : Store.mimeFor(name);
    }

    void view(String p) {
        if (p == null) return;
        Uri u = Uri.parse(p);
        Intent i = new Intent(Intent.ACTION_VIEW);
        if (p.contains("/tree/") && !p.contains("/document/")) {
            Uri doc = DocumentsContract.buildDocumentUriUsingTree(u, DocumentsContract.getTreeDocumentId(u));
            i.setDataAndType(doc, DocumentsContract.Document.MIME_TYPE_DIR);
        } else i.setDataAndType(u, mimeOf(u, Store.name(act, p)));
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try { act.startActivity(Intent.createChooser(i, "Open with")); } catch (Exception ignored) { }
    }

    void share(String p) {
        if (p == null) return;
        Uri u = Uri.parse(p);
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType(mimeOf(u, Store.name(act, p)));
        i.putExtra(Intent.EXTRA_STREAM, u);
        i.setClipData(ClipData.newRawUri("", u));
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try { act.startActivity(Intent.createChooser(i, "Share")); } catch (Exception ignored) { }
    }
}
