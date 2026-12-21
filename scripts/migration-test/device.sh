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

uptime_s() { adb shell cat /proc/uptime | tr -d '\r' | cut -d' ' -f1; }
# Prints how the MY_PACKAGE_REPLACED broadcast to the app is doing: queued,
# dispatched or delivered, and the receiver's log.
broadcast_report() {
  echo "--- broadcast queue for $PKG (uptime $(uptime_s)s)"
  adb shell dumpsys activity broadcasts | tr -d '\r' | grep -B2 -A6 "MY_PACKAGE_REPLACED.*$PKG\|$PKG.*MY_PACKAGE_REPLACED\|ProcessQueue.*$PKG" \
    | grep -vE "^\s*$" | head -40 || true
  adb logcat -d -b events | tr -d '\r' | grep -E "am_proc_start.*$PKG" | tail -3 || true
  adb logcat -d | tr -d '\r' | grep -E "ExpoDynamicAppIcon|Start proc.*$PKG" | tail -10 || true
}

# A normal update, run several times: Android queues MY_PACKAGE_REPLACED when
# the install finishes and the receiver repairs the launcher without the user
# opening the app. How long the broadcast waits in the queue depends on what
# else the system is doing (right after boot it is busy), so the check waits
# for the repair (up to WAIT_S) and prints the delay and the queue state.
WAIT_S=120
for RUN in 1 2 3; do
  SCENARIO="update #$RUN"
  echo "===== scenario: $SCENARIO"
  pick_icon_with_old_package
  adb logcat -c
  adb logcat -b events -c
  echo "--- installing the update (uptime $(uptime_s)s)"
  adb install -r "$NEW" >/dev/null
  T0=$(date +%s)
  echo "--- install finished (uptime $(uptime_s)s)"
  adb shell dumpsys package "$PKG" | tr -d '\r' | grep -E "stopped=" | head -1 || true
  REPAIRED=""
  REPORTED=""
  while [ $(( $(date +%s) - T0 )) -lt "$WAIT_S" ]; do
    if ! main_disabled; then REPAIRED=$(( $(date +%s) - T0 )); break; fi
    if [ -z "$REPORTED" ] && [ $(( $(date +%s) - T0 )) -ge 10 ]; then
      echo "--- not repaired 10 s after the install"
      broadcast_report
      REPORTED=1
    fi
    sleep 1
  done
  if [ -n "$REPAIRED" ]; then
    echo "repaired ${REPAIRED}s after the install finished, without opening the app"
  else
    echo "--- not repaired ${WAIT_S}s after the install"
  fi
  broadcast_report
  state "after the update, before opening the app"
  check_after
done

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
