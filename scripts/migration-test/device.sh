#!/usr/bin/env bash
# Runs on the emulator. For each scenario: install the expo-alternate-app-icons
# 8.0.0 build, pick IconA (8.0.0 disables MainActivity when it switches), then
# install the build made with this package over it (same app id and key) and
# check that the user keeps IconA, has one launcher entry, and that deep links
# open the app. Usage: device.sh <old.apk> <new.apk>
#
# Scenario 1, "update": a normal update. Android sends MY_PACKAGE_REPLACED and
#   the library repairs the launcher before the user opens the app.
# Scenario 2, "force-stopped": the app was force-stopped before the update, so
#   Android sends no broadcast. The user opens it from the launcher; the repair
#   runs at that launch and the duplicate entry goes once the user leaves.
set -uo pipefail
OLD=$1
NEW=$2
PKG=dev.example.iconsmoke
FAIL=0

launchers() {
  adb shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER \
    | tr -d '\r' | grep "^ *$PKG/" || true
}
main_disabled() {
  adb shell dumpsys package "$PKG" | tr -d '\r' | sed -n '/disabledComponents:/,/enabledComponents:/p' | grep -q "$PKG.MainActivity$"
}
state() {
  echo "--- $1"
  if main_disabled; then echo "MainActivity: disabled"; else echo "MainActivity: enabled"; fi
  echo "launcher entries:"
  launchers
}
fail() {
  echo "FAIL ($SCENARIO): $1"
  FAIL=1
}
pick_icon_with_old_package() {
  adb uninstall "$PKG" >/dev/null 2>&1 || true
  adb install "$OLD" >/dev/null
  adb shell am start -W -a android.intent.action.VIEW -d "iconsmoke://set/IconA" "$PKG" >/dev/null
  sleep 8
  state "after picking IconA with expo-alternate-app-icons 8.0.0"
  adb logcat -d -s ReactNativeJS | grep ICONSMOKE || true
  main_disabled || echo "::warning::8.0.0 did not leave MainActivity disabled"
  adb shell input keyevent KEYCODE_HOME
  sleep 2
}
check_after() {
  local count
  if main_disabled; then fail "MainActivity is still disabled"; fi
  count=$(launchers | wc -l | tr -d ' ')
  [ "$count" = "1" ] || fail "expected 1 launcher entry, found $count"
  launchers | grep -q "MainActivityIconA" || fail "the launcher entry is not IconA"
  # Cold start, so the app logs the icon it reads at launch.
  adb shell am force-stop "$PKG"
  adb logcat -c
  OUT=$(adb shell am start -W -a android.intent.action.VIEW -d "iconsmoke://ping" "$PKG" | tr -d '\r')
  echo "$OUT" | grep -E "Status|Error" || true
  echo "$OUT" | grep -q "Status: ok" || fail "the deep link did not open the app"
  sleep 6
  LOG=$(adb logcat -d -s ReactNativeJS | grep ICONSMOKE || true)
  echo "$LOG"
  echo "$LOG" | grep -q "name=IconA" || fail "getAppIconName() did not report IconA"
}

SCENARIO=update
echo "===== scenario: $SCENARIO"
pick_icon_with_old_package
echo "--- before the update"
adb shell dumpsys package "$PKG" | tr -d '\r' | grep -E "stopped=|User 0:" | head -3 || true
adb shell pidof "$PKG" || echo "(no process)"
adb install -r "$NEW" >/dev/null
sleep 10
echo "--- after the update"
adb shell dumpsys package "$PKG" | tr -d '\r' | grep -E "stopped=|User 0:" | head -3 || true
adb shell pidof "$PKG" || echo "(no process)"
adb shell dumpsys activity broadcasts history | tr -d '\r' | grep -B3 -A8 "MY_PACKAGE_REPLACED" | grep -iE "MY_PACKAGE|$PKG|Receiver|dispatch|Delivered|BroadcastRecord" | head -20 || true
adb logcat -d -b all | grep -iE "ExpoDynamicAppIcon|PackageReplaced|MY_PACKAGE_REPLACED" | tail -30 || true
state "after the update, before opening the app"
check_after

SCENARIO=force-stopped
echo "===== scenario: $SCENARIO"
pick_icon_with_old_package
adb shell am force-stop "$PKG"
adb install -r "$NEW" >/dev/null
sleep 4
state "after the update (no broadcast: the app was force-stopped)"
# The user taps the icon they had: the IconA launcher entry.
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivityIconA" -a android.intent.action.MAIN -c android.intent.category.LAUNCHER | tr -d '\r' | grep -E "Status|Error" || true
sleep 8
adb logcat -d -s ReactNativeJS | grep ICONSMOKE || true
state "after opening it from the launcher"
adb shell input keyevent KEYCODE_HOME
sleep 5
state "after leaving the app"
check_after

[ "$FAIL" = "0" ] && echo "PASS: in both scenarios users keep IconA, have one launcher entry, and deep links open the app"
exit "$FAIL"
