#!/usr/bin/env bash
# Lancé par GitHub Actions : la version 1 trouve la version 2, refuse un fichier abîmé, puis l'installe depuis l'appli.
# Les deux versions sont signées avec une clé d'essai et cherchent leur mise à jour sur cette machine.
set -euo pipefail
. android/emulateur.sh
M=$(mktemp -d); cp -r android "$M/"; mkdir "$M/app"
sed -i 's#"https://shadoow111.github.io/morpion-gravite/app/"#"http://10.0.2.2:8123/"#' "$M/android/src/fr/multijeux/MiseAJour.java"; grep -q 10.0.2.2 "$M/android/src/fr/multijeux/MiseAJour.java"
sed -i 's/usesCleartextTraffic="false"/usesCleartextTraffic="true"/' "$M/android/AndroidManifest.xml"
echo essai-essai > "$M/pw"; keytool -genkeypair -keystore "$M/cle.jks" -alias multijeux -keyalg RSA -keysize 2048 -dname CN=Essai -storepass essai-essai -keypass essai-essai 2> /dev/null
export CLE="$M/cle.jks" MOT_DE_PASSE="$M/pw"
bash "$M/android/construire.sh" 1 > /dev/null; cp "$M/app/multijeux.apk" "$M/v1.apk"; bash "$M/android/construire.sh" 2 > /dev/null
(cd "$M/app" && exec python3 -m http.server 8123 > /dev/null 2>&1) &
trap 'adb logcat -d > captures/journal.txt || true; kill %1 %2 2> /dev/null || true' EXIT
version() { adb shell dumpsys package fr.multijeux | grep -o 'versionCode=[0-9]*' | head -1; }
lancer() { adb shell am force-stop fr.multijeux; adb shell am start -W -n fr.multijeux/.Jeu > /dev/null; sleep 12; }
adb install "$M/v1.apk"; [ "$(version)" = versionCode=1 ]
cp "$M/app/version.json" "$M/bon.json"; sed -i 's/"sha256": "[0-9a-f]*"/"sha256": "0000"/' "$M/app/version.json"
lancer; cap 1-abime; adb shell uiautomator dump /sdcard/u.xml > /dev/null || true; adb exec-out cat /sdcard/u.xml | grep -q 'Nouvelle version' && { echo "RATÉ fichier abîmé proposé"; exit 1; }; echo "ok   fichier à la mauvaise empreinte refusé"
cp "$M/bon.json" "$M/app/version.json"
lancer; cap 2-proposee; toucher 'android:id/button1'; sleep 4; cap 3-accord
toucher 'Allow from this source|switch_widget'; sleep 1; adb shell input keyevent BACK; sleep 5; cap 4-confirmation
toucher 'packageinstaller:id/(button1|ok_button)|android:id/button1'
for _ in $(seq 20); do [ "$(version)" = versionCode=2 ] && break; sleep 2; done
[ "$(version)" = versionCode=2 ] || { echo "RATÉ toujours $(version)"; cap echec; exit 1; }
sleep 20 # le numéro change avant la fin de l'installation, qui ferme encore l'appli
lancer; adb shell pidof fr.multijeux > /dev/null; cap 5-apres
echo "ok   version 2 installée depuis l'appli"
