# Photo Layout Studio

An offline layout builder for wall calendar pages, photo collages and print-ready pages. The desktop version runs on Electron, and the Android version runs the same web app inside a WebView.

## What it does

- Builds calendar pages (a photo page plus a date grid) and collage pages from a local photo library, with layouts, backgrounds, stickers, snapping guides and per-date styling.
- Imports photos from folders or from a Google Photos download zip, reads EXIF dates and skips duplicate photos.
- Keeps calendar sets (birthdays, holidays and so on) that can be imported from or exported to a simple Month, Day, Year, Event CSV.
- Exports PNG or JPEG pages, one PDF with every page, or one PDF per page, with optional bleed, crop marks, a blank back cover and an embedded sRGB profile for print shops.
- Imports sticker and background packs, with names, categories and tags taken from a `pack.json` (see `docs/Art_Pack_Brief.md`).

## Run from source

```
npm install
npx electron .
```

## Build the Windows app

```
npx electron-builder --win
```

The installer and portable builds land in `dist/`. `tools/afterPack.js` embeds the icon and version info in the .exe.

## Build the Android app

See `android/README.md`. The build script downloads its own toolchain and signs the APK with a key it creates on the first run. That key is not in this repository.

## Repository layout

- `src/` is the app itself (renderer, layouts, calendar, photo editor, PDF writer and the Electron main process), plus the built-in sticker and background art in `src/assets/`.
- `tools/` holds the scripts that draw the built-in stickers and backgrounds.
- `docs/` holds the briefs for making new art packs.
- `android/` holds the Android wrapper (Java, the WebView bridge and the build script).
- `build/` holds the app icons.

## Third-party material

The Android app bundles fonts from Fontsource under the SIL Open Font License; the license texts are in `android/web/fonts/LICENSES.txt`. The embedded sRGB ICC profile is Graeme Gill's public domain profile.
