#!/usr/bin/env bash
# Runs on the emulator: install the expo-alternate-app-icons 8.0.0 build, pick
# IconA, then install the build made with this package over it (same app id
# and key) and check the result. Usage: device.sh <old.apk> <new.apk>
set -euo pipefail
OLD=$1
NEW=$2
PKG=dev.example.iconsmoke

launchers() {
  adb shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER \
    | tr -d '\r' | grep "^ *$PKG/" || true
}
state() {
  echo "--- component state"
  adb shell dumpsys package "$PKG" | tr -d '\r' | sed -n '/disabledComponents:/,/^ *[a-zA-Z]*:$/p;/enabledComponents:/,/^ *[a-zA-Z]*:$/p' | head -20 || true
  echo "--- launcher entries"
  launchers
}

adb logcat -c
adb install -r "$OLD"
adb shell am start -W -a android.intent.action.VIEW -d "iconsmoke://set/IconA" "$PKG"
sleep 8
echo "=== after picking IconA with expo-alternate-app-icons 8.0.0"
state
adb logcat -d -s ReactNativeJS | grep ICONSMOKE || true
if ! adb shell dumpsys package "$PKG" | tr -d '\r' | sed -n '/disabledComponents:/,/enabledComponents:/p' | grep -q "$PKG.MainActivity$"; then
  echo "::warning::8.0.0 did not leave MainActivity disabled; the repair path was not exercised"
fi

adb shell am force-stop "$PKG" || true
adb logcat -c
adb install -r "$NEW"
sleep 6
echo "=== after updating to @howincodes/expo-dynamic-app-icon (before opening it)"
state

# Open it through a deep link: proves links resolve and MainActivity is enabled.
OUT=$(adb shell am start -W -a android.intent.action.VIEW -d "iconsmoke://ping" "$PKG" | tr -d '\r')
echo "$OUT"
sleep 8
LOG=$(adb logcat -d -s ReactNativeJS | grep ICONSMOKE || true)
echo "$LOG"
echo "=== after opening it"
state

FAIL=0
echo "$OUT" | grep -q "Status: ok" || { echo "FAIL: deep link did not start the app"; FAIL=1; }
if adb shell dumpsys package "$PKG" | tr -d '\r' | sed -n '/disabledComponents:/,/enabledComponents:/p' | grep -q "$PKG.MainActivity$"; then
  echo "FAIL: MainActivity is still disabled"; FAIL=1
fi
COUNT=$(launchers | wc -l | tr -d ' ')
[ "$COUNT" = "1" ] || { echo "FAIL: expected 1 launcher entry, found $COUNT"; FAIL=1; }
launchers | grep -q "MainActivityIconA" || { echo "FAIL: the launcher entry is not IconA"; FAIL=1; }
echo "$LOG" | grep -q "lib=@howincodes/expo-dynamic-app-icon name=IconA" || { echo "FAIL: getAppIconName() did not report IconA"; FAIL=1; }
[ "$FAIL" = "0" ] && echo "PASS: users keep IconA, one launcher entry, deep links work"
exit "$FAIL"
