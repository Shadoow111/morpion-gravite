#!/usr/bin/env bash
# Lancé par GitHub Actions (voir .github/workflows/essai-appli.yml).
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
IMG="system-images;android-34;google_apis;x86_64"; mkdir -p captures
sudo chmod 666 /dev/kvm
(yes || true) | sdkmanager "$IMG" emulator platform-tools > /dev/null
echo no | avdmanager create avd -n essai -k "$IMG" -d pixel_6 --force > /dev/null
emulator -avd essai -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 > captures/emulateur.txt 2>&1 &
timeout 90 adb wait-for-device
timeout 240 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done'
adb shell settings put global window_animation_scale 0
adb shell settings put secure immersive_mode_confirmations confirmed
cap() { adb exec-out screencap -p > "captures/$1.png"; }
# Touche un élément de la page d'après son texte
toucher() { local XY=; for _ in 1 2 3 4 5; do adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb exec-out cat /sdcard/u.xml > captures/u.xml; XY=$(python3 -c '
import re, sys
for n in re.findall(r"<node [^>]*>", open("captures/u.xml", encoding="utf-8").read()):
    if re.search(sys.argv[1], " ".join(re.findall(r" (?:text|content-desc)=\"([^\"]*)", n))):
        a, b, c, d = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n).groups())
        if c > a and d > b: print((a + c) // 2, (b + d) // 2); break
' "$1"); [ -n "$XY" ] && break; sleep 3; done; [ -n "$XY" ] || { echo "RATÉ élément introuvable : $1"; cap echec; exit 1; }; adb shell input tap $XY; echo "ok   touché : $1"; }
vivante() { adb shell pidof fr.multijeux > /dev/null && echo "ok   $1" || { echo "RATÉ $1"; exit 1; }; }
trap 'adb logcat -d > captures/journal.txt || true' EXIT
adb install app/multijeux.apk
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
adb shell am start -W -n fr.multijeux/.Jeu; sleep 25; vivante "ouverture"; cap 1-accueil
# Un jeu, repéré sur l'écran (Pixel 6 : 1080 x 2400)
adb shell input swipe 540 1900 540 900 400; sleep 3; cap 2-defile
adb shell input tap 540 1300; sleep 6; cap 3-jeu; sleep 25; cap 4-jeu; vivante "jeu"
adb shell input keyevent BACK; sleep 1; vivante "un seul retour ne quitte pas"; cap 5-retour
adb shell am force-stop fr.multijeux; adb shell am start -W -a android.intent.action.VIEW -d "https://shadoow111.github.io/morpion-gravite/?join=ABCDE" fr.multijeux; sleep 12; vivante "lien d'invitation"; cap 6-lien
# En ligne : recherche au clavier du téléphone, puis une partie debout et couchée
for J in cuisine loupgarou navale; do
  M=$J; [ $J = loupgarou ] && M=loup; [ $J = navale ] && M=bataille
  adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 0
  adb shell am force-stop fr.multijeux; adb shell am start -W -n fr.multijeux/.Jeu; sleep 12
  toucher 'Rechercher|Cherche|recherche'; sleep 2; adb shell input text "$M"; sleep 2; cap "r-$J-1-recherche"; adb shell input keyevent ENTER; sleep 4; cap "r-$J-2-salon"
  toucher 'Lancer la partie'; sleep 12; cap "r-$J-3-debout"; adb shell settings put system user_rotation 1; sleep 5; cap "r-$J-4-couche"; vivante "$J"
done
adb shell settings put system user_rotation 0
adb shell am force-stop fr.multijeux; adb shell svc wifi disable; adb shell svc data disable; sleep 5
adb shell am start -W -n fr.multijeux/.Jeu; sleep 12; vivante "hors ligne"; cap 7-hors-ligne
# Partie hors ligne contre des bots
toucher 'Riposte'; sleep 4; cap 8-salon; for _ in 1 2 3 4; do adb shell input swipe 300 2000 300 300 200; sleep 1; done; sleep 2; cap 80-salon-bas; adb shell input tap 540 2119; sleep 12; cap 9-partie
# Écran animé : illisible par uiautomator, on touche « Tir » par sa position
adb shell input swipe 765 2139 765 2139 1200 & sleep 0.9; cap 91-tir; wait $!; vivante "partie lancée"
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 5; cap 90-paysage; vivante "paysage"
adb logcat -d | grep -E "FATAL EXCEPTION|E AndroidRuntime" && exit 1 || echo "ok   aucun plantage"
