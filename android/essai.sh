#!/usr/bin/env bash
# Lancé par GitHub Actions (voir .github/workflows/essai-appli.yml).
set -euo pipefail
. android/emulateur.sh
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
adb shell am force-stop fr.multijeux; adb shell svc wifi disable; adb shell svc data disable; sleep 5
adb shell am start -W -n fr.multijeux/.Jeu; sleep 12; vivante "hors ligne"; cap 7-hors-ligne
# Partie hors ligne contre des bots
toucher 'Riposte'; sleep 4; cap 8-salon; for _ in 1 2 3 4; do adb shell input swipe 300 2000 300 300 200; sleep 1; done; sleep 2; cap 80-salon-bas; adb shell input tap 540 2119; sleep 12; cap 9-partie
# Écran animé : illisible par uiautomator, on touche « Tir » par sa position
adb shell input swipe 765 2139 765 2139 1200 & sleep 0.9; cap 91-tir; wait $!; vivante "partie lancée"
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 5; cap 90-paysage; vivante "paysage"
# Toujours hors ligne : recherche au clavier du téléphone, puis une partie debout et couchée
for J in cuisine loup bataille love; do
  adb shell settings put system user_rotation 0; adb shell am force-stop fr.multijeux; adb shell am start -W -n fr.multijeux/.Jeu; sleep 9
  toucher 'hubQ'; sleep 2; adb shell input text "$J"; sleep 2; cap "r-$J-1-recherche"; adb shell input keyevent ENTER; sleep 4; cap "r-$J-2-salon"
  for _ in 1 2 3 4 5; do adb shell input swipe 300 2000 300 300 200; sleep 0.6; done; toucher 'Lancer la partie'; sleep 13; cap "r-$J-3-debout"
  adb shell settings put system user_rotation 1; sleep 5; cap "r-$J-4-couche"; vivante "$J"
done
adb logcat -d | grep -E "Process: fr.multijeux" && exit 1 || echo "ok   aucun plantage"
