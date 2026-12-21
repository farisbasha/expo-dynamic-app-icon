#!/usr/bin/env bash
# Runs on the emulator. For each scenario: install the expo-alternate-app-icons
# 8.0.0 build, pick IconA (8.0.0 disables MainActivity when it switches), then
# install the build made with this package over it (same app id and key) and
# check that the user keeps IconA, has one launcher entry, and that deep links
# open the app. Usage: device.sh <old.apk> <new.apk>
#
# Scenario 1, "update" (run UPDATE_RUNS times): a normal update. Android sends
#   MY_PACKAGE_REPLACED and the library repairs the launcher before the user
#   opens the app. The broadcast is queued by Android: usually delivered within
#   a second, but on a busy system (right after boot, other apps' broadcasts
#   ahead of it) it waited up to 13 s here, so the check waits up to WAIT_S.
# Scenario 2, "force-stopped": the app was force-stopped before the update, so
#   Android sends no broadcast. The user opens it from the launcher; the repair
#   runs at that launch and the duplicate entry goes once the user leaves.
set -uo pipefail
OLD=$1
NEW=$2
PKG=dev.example.iconsmoke
FAIL=0
# Full dumps for the workflow artifact (DUMP_DIR is set by the workflow).
DUMP_DIR=${DUMP_DIR:-/tmp/migration-dumps}
mkdir -p "$DUMP_DIR"
dump_all() {
  local tag
  tag=$(echo "$1" | tr -c 'A-Za-z0-9_-' '_')
  adb shell dumpsys activity broadcasts > "$DUMP_DIR/$tag.broadcasts.txt" 2>&1
  adb shell dumpsys package "$PKG" > "$DUMP_DIR/$tag.package.txt" 2>&1
  adb logcat -d -b all > "$DUMP_DIR/$tag.logcat.txt" 2>&1
}
pkg_flags() {
  echo "$1: $(adb shell dumpsys package "$PKG" | tr -d '\r' | grep -oE 'stopped=[a-z]+ notLaunched=[a-z]+' | head -1), pid: $(adb shell pidof "$PKG" | tr -d '\r' || true)"
}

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
  echo "disabled/enabled components:"
  adb shell dumpsys package "$PKG" | tr -d '\r' | grep -A2 -E "^ *(disabled|enabled)Components:" | head -8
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

# A normal update: the repair must happen without the user opening the app,
# within WAIT_S of the install. The delay and the queue state are printed.
WAIT_S=60
for RUN in $(seq 1 "${UPDATE_RUNS:-3}"); do
  SCENARIO="update #$RUN"
  echo "===== scenario: $SCENARIO"
  pick_icon_with_old_package
  adb logcat -b all -c
  pkg_flags "before the update"
  echo "--- installing the update (uptime $(uptime_s)s)"
  adb install -r "$NEW" >/dev/null
  T0=$(date +%s)
  echo "--- install finished (uptime $(uptime_s)s)"
  pkg_flags "right after the update"
  if [ "$RUN" = "1" ]; then
    echo "receiver as installed (resolver entry):"
    adb shell dumpsys package "$PKG" | tr -d '\r' | grep -A3 "MY_PACKAGE_REPLACED" | head -8
    adb shell dumpsys package "$PKG" | tr -d '\r' | grep -B1 -A2 "PackageReplacedReceiver" | head -12
  fi
  REPAIRED=""
  REPORTED=""
  while [ $(( $(date +%s) - T0 )) -lt "$WAIT_S" ]; do
    if ! main_disabled; then REPAIRED=$(( $(date +%s) - T0 )); break; fi
    if [ -z "$REPORTED" ] && [ $(( $(date +%s) - T0 )) -ge 10 ]; then
      echo "--- not repaired 10 s after the install"
      broadcast_report
      dump_all "update$RUN-at10s"
      REPORTED=1
    fi
    sleep 1
  done
  if [ -n "$REPAIRED" ]; then
    echo "repaired ${REPAIRED}s after the install finished, without opening the app"
  else
    fail "not repaired ${WAIT_S}s after the install (no MY_PACKAGE_REPLACED delivery)"
  fi
  broadcast_report
  dump_all "update$RUN-end"
  state "after the update, before opening the app"
  check_after
done

SCENARIO=force-stopped
echo "===== scenario: $SCENARIO"
pick_icon_with_old_package
adb shell am force-stop "$PKG"
adb logcat -b all -c
pkg_flags "before the update"
adb install -r "$NEW" >/dev/null
sleep 4
pkg_flags "after the update"
broadcast_report
dump_all "forcestopped-after-install"
state "after the update (the app was force-stopped, so Android sent no MY_PACKAGE_REPLACED)"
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
