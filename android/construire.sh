#!/usr/bin/env bash
# Fabrique et signe app/multijeux.apk. À relancer seulement si l'enveloppe Android change (les jeux se mettent à jour par le site).
# Écrire d'abord android/nouveautes.txt (une nouveauté par ligne). Usage : android/construire.sh <numéro de version entier>. La clé de signature reste sur le serveur, dans ~/.secrets.
set -euo pipefail
V=${1:?numéro de version}; cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-$HOME/.local/share/android-sdk}; BT=$SDK/build-tools/35.0.0; JAR=$SDK/platforms/android-35/android.jar
KS=${CLE:-$HOME/.secrets/multijeux-release.jks}; PW=${MOT_DE_PASSE:-$HOME/.secrets/multijeux-keystore.pw}
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; mkdir "$W/classes"
"$BT/aapt2" compile --dir res -o "$W/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 34 --version-code "$V" --version-name "1.$V" -o "$W/base.apk" --java "$W" "$W/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -nowarn -encoding UTF-8 -source 11 -target 11 -cp "$JAR" -d "$W/classes" $(find src "$W" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$W" $(find "$W/classes" -name '*.class')
python3 - "$W" <<'PY'
import sys, zipfile
zipfile.ZipFile(sys.argv[1] + '/base.apk', 'a', zipfile.ZIP_DEFLATED).write(sys.argv[1] + '/classes.dex', 'classes.dex')
PY
"$BT/zipalign" -f -p 4 "$W/base.apk" "$W/aligned.apk"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias multijeux --ks-pass "file:$PW" --out ../app/multijeux.apk "$W/aligned.apk"
rm -f ../app/multijeux.apk.idsig
"$BT/apksigner" verify --verbose ../app/multijeux.apk | head -4
echo "$V" > ../app/version.txt # lu par la version 1 de l'appli
python3 - "$V" > ../app/version.json <<'PY'
import hashlib, json, sys
b = open('../app/multijeux.apk', 'rb').read()
print(json.dumps({'version': int(sys.argv[1]), 'octets': len(b), 'sha256': hashlib.sha256(b).hexdigest(), 'nouveautes': [l.strip() for l in open('nouveautes.txt', encoding='utf-8') if l.strip()]}, ensure_ascii=False, indent=1))
PY
ls -l ../app
