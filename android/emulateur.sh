# Démarre un émulateur dans GitHub Actions et fournit cap (capture) et toucher (élément d'après son texte). À charger avec « . ».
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
toucher() { local XY=; for _ in 1 2 3 4 5; do adb shell uiautomator dump /sdcard/u.xml > /dev/null || { sleep 3; continue; }; adb exec-out cat /sdcard/u.xml > captures/u.xml; XY=$(python3 -c '
import re, sys
for n in re.findall(r"<node [^>]*>", open("captures/u.xml", encoding="utf-8").read()):
    if re.search(sys.argv[1], " ".join(re.findall(r" (?:text|content-desc|resource-id)=\"([^\"]*)", n))):
        a, b, c, d = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n).groups())
        if c > a and d > b: print((a + c) // 2, (b + d) // 2); break
' "$1"); [ -n "$XY" ] && break; sleep 3; done; [ -n "$XY" ] || { echo "RATÉ élément introuvable : $1"; cap echec; exit 1; }; adb shell input tap $XY; echo "ok   touché : $1"; }
