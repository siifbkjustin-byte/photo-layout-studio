#!/usr/bin/env bash
# Builds the Android APK from the shared web app (src/) plus the Android pieces in this folder.
# Tools: android.jar, aapt2 (from Apktool), dx (from dex2jar) and uber-apk-signer, kept in $TOOLS.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"
TOOLS="${TOOLS:-/tmp/andk}"
OUT="$HERE/build"
VERSION="$(node -p "require('$ROOT/package.json').version")"
CODE="$(echo "$VERSION" | awk -F. '{ printf "%d", $1*10000 + $2*100 + $3 }')"

fetch() { [ -f "$TOOLS/$2" ] || curl -sfL --max-time 300 -o "$TOOLS/$2" "$1"; }
mkdir -p "$TOOLS"
fetch https://raw.githubusercontent.com/Sable/android-platforms/master/android-34/android.jar android.jar
fetch https://github.com/iBotPeaches/Apktool/releases/download/v2.10.0/apktool_2.10.0.jar apktool_2.10.0.jar
fetch https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar uber-apk-signer-1.3.0.jar
fetch https://github.com/pxb1988/dex2jar/releases/download/v2.4/dex-tools-v2.4.zip dex-tools-v2.4.zip
[ -x "$TOOLS/tools/prebuilt/linux/aapt2_64" ] || { (cd "$TOOLS" && unzip -o -q apktool_2.10.0.jar prebuilt/linux/aapt2_64 -d tools); chmod +x "$TOOLS/tools/prebuilt/linux/aapt2_64"; }
[ -d "$TOOLS/dex2jar" ] || (cd "$TOOLS" && unzip -q -o dex-tools-v2.4.zip -d dex2jar)
AAPT2="$TOOLS/tools/prebuilt/linux/aapt2_64"
DX="$(ls "$TOOLS"/dex2jar/*/lib/dx-*.jar | head -1)"
ANDROID_JAR="$TOOLS/android.jar"

rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/assets/www" "$OUT/res"

# ---- web app
cp -r "$ROOT/src/." "$OUT/assets/www/" && rm -f "$OUT/assets/www/main.js" "$OUT/assets/www/preload.js"
cp -r "$HERE/web/." "$OUT/assets/www/"
python3 - "$OUT/assets/www/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
s = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>',
  '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; img-src \'self\' data: blob:; style-src \'self\' \'unsafe-inline\'; script-src \'self\'; connect-src \'self\'; font-src \'self\'">\n'
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">', s, count=1)
s = s.replace('<link rel="stylesheet" href="styles.css">', '<link rel="stylesheet" href="fonts.css">\n<link rel="stylesheet" href="styles.css">\n<link rel="stylesheet" href="android.css">', 1)
s = s.replace('<script src=', '<script src="android.js"></script>\n<script src=', 1)
assert 'android.js' in s and 'android.css' in s and 'viewport' in s
open(p, 'w', encoding='utf-8').write(s)
PY

# ---- resources: launcher icons from the app icon
cp -r "$HERE/res/." "$OUT/res/"
python3 - "$ROOT/src/assets/icon.png" "$OUT/res" <<'PY'
import sys, os
from PIL import Image
src, res = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
for d, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
    os.makedirs(f'{res}/mipmap-{d}', exist_ok=True)
    im.resize((px, px), Image.LANCZOS).save(f'{res}/mipmap-{d}/ic_launcher.png', optimize=True)
PY

# ---- manifest with this version
sed -e "s/android:versionCode=\"[0-9]*\"/android:versionCode=\"$CODE\"/" -e "s/android:versionName=\"[^\"]*\"/android:versionName=\"$VERSION\"/" "$HERE/AndroidManifest.xml" > "$OUT/AndroidManifest.xml"

# ---- code
javac -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -Xlint:-options -encoding UTF-8 -d "$OUT/classes" "$HERE"/java/com/photolayoutstudio/app/*.java 2>&1 | grep -v "Picked up\|deprecat\|Recompile" || true
java -cp "$DX" com.android.dx.command.Main --dex --min-sdk-version=26 --output="$OUT/classes.dex" "$OUT/classes" 2>&1 | grep -v "Picked up" || true
[ -s "$OUT/classes.dex" ] || { echo "dex failed"; exit 1; }

# ---- package
"$AAPT2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$AAPT2" link -o "$OUT/unsigned.apk" -I "$ANDROID_JAR" --manifest "$OUT/AndroidManifest.xml" -A "$OUT/assets" \
  -0 jpg -0 jpeg -0 png -0 webp -0 woff2 "$OUT/res.zip"
(cd "$OUT" && zip -q unsigned.apk classes.dex)

# ---- sign (a key kept with the project, so updates install over the old version)
KS="$HERE/release.jks"
if [ ! -f "$KS" ]; then
  PW="$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 20)"
  keytool -genkeypair -keystore "$KS" -alias pls -keyalg RSA -keysize 2048 -validity 12000 -storepass "$PW" -keypass "$PW" -dname "CN=Photo Layout Studio" 2>&1 | grep -v "Picked up" || true
  printf 'storePassword=%s\nkeyAlias=pls\n' "$PW" > "$HERE/keystore.properties"
fi
PW="$(grep storePassword "$HERE/keystore.properties" | cut -d= -f2)"
java -jar "$TOOLS/uber-apk-signer-1.3.0.jar" -a "$OUT/unsigned.apk" -o "$OUT/signed" --ks "$KS" --ksAlias pls --ksPass "$PW" --ksKeyPass "$PW" 2>&1 | grep -v "Picked up" | tail -4
mkdir -p "$ROOT/dist"
cp "$OUT"/signed/*.apk "$ROOT/dist/PhotoLayoutStudio-$VERSION.apk"
ls -la "$ROOT/dist/PhotoLayoutStudio-$VERSION.apk"
