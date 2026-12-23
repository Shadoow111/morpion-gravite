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
cap() { adb exec-out screencap -p > "captures/$1.png"; }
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
adb logcat -d | grep -E "FATAL EXCEPTION|E AndroidRuntime" && exit 1 || echo "ok   aucun plantage"
