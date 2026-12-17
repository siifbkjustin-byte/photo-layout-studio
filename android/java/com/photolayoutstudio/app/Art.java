package com.photolayoutstudio.app;

import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** Reads sticker and background art to import: loose files, folders (category per subfolder) and zip packs with pack.json. */
final class Art {
    private Art() { }

    static File staging(Context c) { return new File(c.getCacheDir(), "art-staging"); }

    /** a file or folder, either on disk (an unpacked zip) or in a folder the user picked */
    abstract static class Node {
        abstract String name();
        abstract boolean dir();
        abstract List<Node> kids();
        abstract String src();
        abstract InputStream open(Context c) throws IOException;
    }

    static final class FNode extends Node {
        final File f;
        FNode(File f) { this.f = f; }
        String name() { return f.getName(); }
        boolean dir() { return f.isDirectory(); }
        List<Node> kids() { List<Node> o = new ArrayList<Node>(); File[] k = f.listFiles(); if (k != null) for (File x : k) o.add(new FNode(x)); return o; }
        String src() { return f.getAbsolutePath(); }
        InputStream open(Context c) throws IOException { return new FileInputStream(f); }
    }

    static final class DNode extends Node {
        final Context c; final Uri tree; final String id, nm; final boolean isDir;
        DNode(Context c, Uri tree, String id, String nm, boolean isDir) { this.c = c; this.tree = tree; this.id = id; this.nm = nm; this.isDir = isDir; }
        String name() { return nm; }
        boolean dir() { return isDir; }
        List<Node> kids() {
            List<Node> o = new ArrayList<Node>();
            Cursor cur = null;
            try {
                cur = c.getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, id), Bridge.DOC_COLS, null, null, null);
                while (cur != null && cur.moveToNext()) o.add(new DNode(c, tree, cur.getString(0), cur.getString(1), DocumentsContract.Document.MIME_TYPE_DIR.equals(cur.getString(2))));
            } catch (Exception ignored) {
            } finally { if (cur != null) cur.close(); }
            return o;
        }
        String src() { return DocumentsContract.buildDocumentUriUsingTree(tree, id).toString(); }
        InputStream open(Context cx) throws IOException { return Store.open(cx, src()); }
    }

    static boolean junk(String n) { return n == null || n.startsWith(".") || n.equals("__MACOSX"); }

    static String niceName(String file) {
        String t = file.replaceAll("\\.[^.]+$", "").replaceAll("[_-]+", " ").replaceAll("\\s+", " ").trim();
        return t.isEmpty() ? "Untitled" : t.substring(0, 1).toUpperCase(Locale.US) + t.substring(1);
    }

    static String stem(String file) { return file.replaceAll("\\.[^.]+$", ""); }

    static JSONObject scan(Context c, JSONArray paths) throws Exception {
        JSONObject out = new JSONObject().put("packs", new JSONArray()).put("items", new JSONArray()).put("errors", new JSONArray());
        Store.deleteTree(staging(c));
        int n = 0;
        if (paths == null) return out;
        for (int i = 0; i < paths.length(); i++) {
            String p = paths.getString(i);
            String nm = Store.name(c, p);
            try {
                if (Store.isContent(p) && p.contains("/tree/") && !p.contains("/document/")) {
                    Uri tree = Uri.parse(p);
                    scanRoot(c, new DNode(c, tree, DocumentsContract.getTreeDocumentId(tree), nm, true), out);
                } else if (Store.ext(nm).equals("zip")) {
                    File dest = new File(staging(c), "z" + (n++));
                    dest.mkdirs();
                    unzip(c, p, dest);
                    scanRoot(c, new FNode(dest), out);
                } else if (Store.ART_EXT.contains(Store.ext(nm))) {
                    out.getJSONArray("items").put(item(p, nm, null, "", null, null, niceName(nm), null, new JSONArray(), null));
                } else out.getJSONArray("errors").put(nm + " is not a PNG, WebP, SVG, JPG or zip file.");
            } catch (Exception e) {
                out.getJSONArray("errors").put(nm + ": " + e.getMessage());
            }
        }
        return out;
    }

    static JSONObject item(String src, String file, String pack, String credit, String id, String type, String name, String category, JSONArray tags, Double width) throws Exception {
        JSONObject o = new JSONObject();
        o.put("src", src).put("pack", pack == null ? JSONObject.NULL : pack).put("credit", credit == null ? "" : credit)
            .put("id", id == null ? JSONObject.NULL : id).put("stem", stem(file)).put("type", type == null ? JSONObject.NULL : type)
            .put("name", name).put("category", category == null ? JSONObject.NULL : category).put("tags", tags)
            .put("width", width == null ? JSONObject.NULL : width);
        return o;
    }

    static void unzip(Context c, String p, File dest) throws IOException {
        String root = dest.getCanonicalPath() + File.separator;
        ZipInputStream zin = new ZipInputStream(Store.open(c, p));
        try {
            ZipEntry e;
            byte[] b = new byte[131072];
            while ((e = zin.getNextEntry()) != null) {
                if (e.isDirectory()) continue;
                String nm = e.getName().replace('\\', '/');
                if (!(Store.ART_EXT.contains(Store.ext(nm)) || nm.toLowerCase(Locale.US).matches("(^|.*/)pack\\.json"))) continue;
                String rel = Bridge.safeRel(nm);
                if (rel == null) continue;
                File t = new File(dest, rel);
                if (!t.getCanonicalPath().startsWith(root)) continue;
                t.getParentFile().mkdirs();
                OutputStream o = new FileOutputStream(t);
                int k;
                try { while ((k = zin.read(b)) > 0) o.write(b, 0, k); } finally { o.close(); }
            }
        } finally { zin.close(); }
    }

    static void scanRoot(Context c, Node root, JSONObject out) throws Exception {
        Node base = root;
        List<Node> top = new ArrayList<Node>();
        for (Node k : root.kids()) if (!junk(k.name())) top.add(k);
        if (top.size() == 1 && top.get(0).dir()) base = top.get(0);
        Node packFile = null;
        for (Node k : base.kids()) if (!k.dir() && k.name().equalsIgnoreCase("pack.json")) packFile = k;
        JSONObject pack = null;
        if (packFile != null) {
            try { pack = new JSONObject(new String(Store.readAll(packFile.open(c)), "UTF-8")); } catch (Exception ignored) { pack = null; }
        }
        JSONArray items = out.getJSONArray("items");
        if (pack != null && pack.optJSONArray("items") != null) {
            String pid = pack.optString("id", pack.optString("name", base.name())).toLowerCase(Locale.US).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
            if (pid.isEmpty()) pid = "pack";
            String credit = pack.optString("credit", "");
            JSONArray list = pack.getJSONArray("items");
            out.getJSONArray("packs").put(new JSONObject().put("id", pid).put("name", pack.optString("name", pid)).put("credit", credit).put("count", list.length()));
            for (int i = 0; i < list.length(); i++) {
                JSONObject it = list.optJSONObject(i);
                String file = it == null ? null : it.optString("file", null);
                Node f = file == null ? null : resolve(base, file);
                if (f == null || !Store.ART_EXT.contains(Store.ext(f.name()))) { out.getJSONArray("errors").put("Missing or unsupported file in pack: " + file); continue; }
                String type = it.optString("type", "");
                JSONArray tags = new JSONArray();
                JSONArray tg = it.optJSONArray("tags");
                if (tg != null) for (int k = 0; k < Math.min(30, tg.length()); k++) tags.put(tg.optString(k));
                double w = it.optDouble("width", 0);
                items.put(item(f.src(), f.name(), pid, credit, it.has("id") ? it.optString("id") : null,
                    type.equals("background") ? "background" : type.equals("sticker") ? "sticker" : null,
                    it.has("name") ? it.optString("name") : niceName(f.name()), it.has("category") ? it.optString("category") : null, tags, w > 0 ? w : null));
            }
            return;
        }
        walk(c, base, new ArrayList<String>(), items);
    }

    static Node resolve(Node base, String rel) {
        Node cur = base;
        for (String seg : rel.replace('\\', '/').split("/")) {
            if (seg.isEmpty() || seg.equals(".")) continue;
            if (seg.equals("..")) return null;
            Node next = null;
            for (Node k : cur.kids()) if (k.name().equals(seg)) { next = k; break; }
            if (next == null) return null;
            cur = next;
        }
        return cur == base ? null : cur;
    }

    static void walk(Context c, Node dir, List<String> segs, JSONArray items) throws Exception {
        for (Node k : dir.kids()) {
            if (junk(k.name())) continue;
            if (k.dir()) {
                List<String> s2 = new ArrayList<String>(segs);
                s2.add(k.name());
                if (s2.size() < 8) walk(c, k, s2, items);
            } else if (Store.ART_EXT.contains(Store.ext(k.name()))) {
                String type = null, category = null;
                for (String sg : segs) {
                    String l = sg.toLowerCase(Locale.US);
                    if (l.equals("stickers") || l.equals("sticker")) type = "sticker";
                    else if (l.equals("backgrounds") || l.equals("background")) type = "background";
                    else category = sg;
                }
                items.put(item(k.src(), k.name(), null, "", null, type, niceName(k.name()), category, new JSONArray(), null));
            }
        }
    }
}
