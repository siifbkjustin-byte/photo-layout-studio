# Photo Layout Studio for Android

The Android app runs the same web app as the desktop version (`../src`) inside a WebView.
`web/android.js` gives the page the same `window.api` the desktop gets from Electron, backed by the Java code in `java/`:
folders and files go through Android's own pickers (Storage Access Framework), photos and art are served to the page
from `https://appassets.androidplatform.net/` (`/file/`, `/thumb/`, `/user/`), and the app files come from `assets/www`.

Build: `bash build.sh` (needs Java, Python with Pillow, zip and curl; it downloads android.jar, Apktool's aapt2,
dex2jar's dx and uber-apk-signer into $TOOLS). The APK lands in `../dist`.

The first build makes a signing key (`release.jks` plus `keystore.properties` with its password). Both are left out of the
repository on purpose, so keep your own copy somewhere safe: an update only installs over the app when it's signed with
the same key (otherwise the old app has to be uninstalled first, which clears its data).
