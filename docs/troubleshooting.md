# Troubleshooting

Answers to the problems people hit most with alternate app icons in Expo and React Native, for
`@howincodes/expo-dynamic-app-icon` 4.1. Start with the checker: it finds most config and image
problems before you build.

```sh
npx expo-dynamic-app-icon doctor
```

- [Nothing happens, or `isSupported()` is `false`](#nothing-happens-or-issupported-is-false)
- [`Cannot find native module 'ExpoDynamicAppIcon'`](#cannot-find-native-module-expodynamicappicon)
- [`expo-doctor` asks for `expo-modules-core`](#expo-doctor-asks-for-expo-modules-core)
- [I changed the icons in app.json, but the app still has the old ones](#i-changed-the-icons-in-appjson-but-the-app-still-has-the-old-ones)
- [Android: the icon does not change](#android-the-icon-does-not-change)
- [Android: the app closes, or the home-screen icon moves, when the icon changes](#android-the-app-closes-or-the-home-screen-icon-moves-when-the-icon-changes)
- [Android: deep links or notification taps stop working after an icon change](#android-deep-links-or-notification-taps-stop-working-after-an-icon-change)
- [Android: two launcher icons after an update](#android-two-launcher-icons-after-an-update)
- [Android: the icon is cut off, too small, or has a white square](#android-the-icon-is-cut-off-too-small-or-has-a-white-square)
- [iOS: an alert appears every time the icon changes](#ios-an-alert-appears-every-time-the-icon-changes)
- [iOS: the icon has a white background](#ios-the-icon-has-a-white-background)
- [iOS: a Liquid Glass (`.icon`) alternate does not build or has no preview](#ios-a-liquid-glass-icon-alternate-does-not-build-or-has-no-preview)
- [iOS: `setAppIcon` rejects with `APP_NOT_ACTIVE` or `ICON_CHANGE_IN_PROGRESS`](#ios-setappicon-rejects-with-app_not_active-or-icon_change_in_progress)
- [`UNKNOWN_ICON` for an icon that is in my config](#unknown_icon-for-an-icon-that-is-in-my-config)
- [Prebuild stops with an icon name error](#prebuild-stops-with-an-icon-name-error)
- [TypeScript: `IconName` is just `string`](#typescript-iconname-is-just-string)
- [Migrating from another package](#migrating-from-another-package)

## Nothing happens, or `isSupported()` is `false`

- **Expo Go cannot change the app icon.** The icons are native resources compiled into your app,
  so you need a development build (`npx expo run:ios`, `npx expo run:android` or EAS Build).
  `isSupported()` is `false` in Expo Go and on Mac Catalyst.
- **The native project was built without the plugin.** Add the plugin to `app.json`, then run
  `npx expo prebuild --clean` and build again. `setAppIcon` rejects with `NOT_CONFIGURED` until
  then.
- Check what the build contains: `getAvailableIcons()` lists the icons built into this app for
  this platform.

## `Cannot find native module 'ExpoDynamicAppIcon'`

This error comes from 3.x and older, which required the native module. 4.x loads it as optional:
in Expo Go, or in a development build made before you installed the package, calls are no-ops
with one warning and `isSupported()` is `false` instead of a crash
([#3](https://github.com/farisbasha/expo-dynamic-app-icon/issues/3)). Update to 4.x
([upgrade guide](./migrate/from-3x.md)), then rebuild the app: `npx expo prebuild --clean` and
`npx expo run:ios` / `npx expo run:android`, or a new EAS development build.

## `expo-doctor` asks for `expo-modules-core`

Fixed in 4.0.0: `expo-modules-core` is an optional peer dependency, because Expo installs it for
you. On 3.x, `expo-doctor` asked you to install it and then flagged it once you had. Update to 4.x
and remove `expo-modules-core` from your `package.json` if you only added it for this package
([#13](https://github.com/farisbasha/expo-dynamic-app-icon/issues/13)).

## I changed the icons in app.json, but the app still has the old ones

Adding, removing or changing an icon changes native files, so it needs `npx expo prebuild --clean`
and a new build. A JavaScript reload or an over-the-air update (EAS Update) is not enough.

## Android: the icon does not change

By default, Android applies the change **once the user has left the app** (the app has had no
visible screen for 1.5 s), not while it is on screen. That is on purpose: see the next question.

- Press Home and look again after a moment. `getAppIcon()` keeps returning the old icon until the
  change is applied; `getIconState()` and `addIconChangeListener` show the pending change.
- To switch at once, pass `apply: "now"`: `await setAppIcon("sunset", { apply: "now" })`. The
  `expo-alternate-app-icons` names (`setAlternateAppIcon`, `resetAppIcon`) already default to
  `"now"`.
- The icon only exists on Android if its config entry has an `android` image. An iOS-only icon
  rejects with `UNKNOWN_ICON` on Android.

## Android: the app closes, or the home-screen icon moves, when the icon changes

Android changes the icon by switching which launcher entry (`activity-alias`) is enabled. Some
launchers react to that by closing the app's task or by moving or removing the home-screen
shortcut. The library never kills the app itself (`DONT_KILL_APP`).

That is why the default timing, `apply: "background"`, waits until the user has left the app.
Use `apply: "now"` only where a visible switch is fine, and `apply: "nextLaunch"` if you want the
change at the next cold start. Details: [Android: how switching works](../README.md#android-how-switching-works).

## Android: deep links or notification taps stop working after an icon change

This package never disables `MainActivity`, so the intent filters for deep links stay active
whatever icon is selected.

- **Notification libraries:** point them at the activity class, not at a launcher entry, because
  launcher entries switch with the icon. For Notifee: `launchActivity: "com.yourapp.MainActivity"`.
- **Coming from another icon package:** some older packages (for example `expo-alternate-app-icons`
  8.0.0 and older, `@mozzius/expo-dynamic-app-icon`, and 3.x of this package) disabled
  `MainActivity` while an alternate icon was active. After your update with this package installs,
  it re-enables `MainActivity`. See the next question for when that happens.

## Android: two launcher icons after an update

When users of an older icon package (or of 3.x of this package) get your update, Android sends the
app a "package replaced" broadcast. The library uses it to re-enable `MainActivity` and remove the
duplicate launcher entry, without the user opening the app. Android queues that broadcast: it
usually arrives within a second, and in our emulator runs it took up to 13 s on a busy device.

- If the user opens the app first, the same repair runs at that launch.
- Android does not send the broadcast to an app that was force-stopped; then the repair runs at the
  first launch, and the duplicate disappears the next time the user leaves the app.
- If you **removed or renamed** an icon that some users had selected, list the old names in
  `android.retiredIcons`, so those users keep a launcher entry and are moved to the primary icon.
  See [renaming or removing icons](../README.md#android-renaming-or-removing-icons).

## Android: the icon is cut off, too small, or has a white square

- **Cut off:** launchers mask adaptive icons to a circle, squircle or other shape. Keep the
  artwork inside the 66dp safe zone of the 108dp canvas (the central 61%). `doctor` reports
  `android-safe-zone`.
- **Whole icon masked, no transparency:** an adaptive `foregroundImage` must have transparent
  pixels around the artwork (`android-foreground-opaque`), with the colour or picture behind it in
  `backgroundColor` or `backgroundImage`.
- **Small icon on a white square:** a plain `android: "./icon.png"` path makes a legacy icon,
  which some launchers shrink onto a white background. Use the adaptive form
  `{ foregroundImage, backgroundColor }` instead (`doctor` reports `android-not-adaptive`).
- **Themed icons (Android 13+) show the wrong shape:** add a `monochromeImage`, a white silhouette
  on transparency.
- `npx expo-dynamic-app-icon generate` makes every layer from one picture. Sizes and rules:
  [icon-assets.md](./icon-assets.md#android).

## iOS: an alert appears every time the icon changes

iOS shows that alert for every app that changes its icon through the public API, and
`setAppIcon` settles after the user dismisses it. There is no public way to hide it.
`ios.allowSilent: true` compiles in a private UIKit method that skipped the alert on some iOS
versions; users report the alert still appears on iOS 26.1 and later, and private API can lead to
App Review rejection. The option needs CocoaPods: with Swift Package Manager (`ios.useCocoaPods:
false`, which the Expo SDK 59 pre-release template sets for new apps) it has no effect, and prebuild prints a warning.
Details: [iOS: the system alert](../README.md#ios-the-system-alert).

## iOS: the icon has a white background

iOS app icons must be opaque, so the plugin flattens transparent pixels of the light icon onto
white. Give the icon a background of your own in the image, or add iOS 18 `dark` and `tinted`
variants (`{ light, dark, tinted }`), which keep their transparency. `doctor` reports
`ios-transparency`.

## iOS: a Liquid Glass (`.icon`) alternate does not build or has no preview

- **Xcode 26.4 or newer** compiles Icon Composer `.icon` folders. Check with `xcodebuild -version`
  locally; on EAS Build, use a build image with Xcode 26.4 or newer (`ios.image` in `eas.json`).
  Xcode makes the flat fallbacks for iOS 18 and older itself, so each `.icon` adds about 1–3 MB.
- **One kind per icon:** an icon is either a `.icon` folder (`{ icon: "./glass.icon" }`) or PNG
  variants (`{ light, dark, tinted }`), not both. A PNG set with the same name next to a `.icon` is
  ignored by Xcode.
- **The folder must be what Icon Composer saved:** an `icon.json` and every image it names under
  `Assets/`. `doctor` reports `ios-icon-composer-invalid` and `ios-icon-composer-asset-missing`.
- **No picker preview** when prebuild ran without Xcode 26 (for example on Linux or Windows): give
  the icon a `preview` image (`preview-missing`). More in
  [icon-assets.md](./icon-assets.md#ios).

## iOS: `setAppIcon` rejects with `APP_NOT_ACTIVE` or `ICON_CHANGE_IN_PROGRESS`

- `APP_NOT_ACTIVE`: iOS only changes the icon while the app is in the foreground and active. Call
  it from a user action, not from a background task or while the app is starting up or going to
  the background.
- `ICON_CHANGE_IN_PROGRESS`: an earlier change has not finished (iOS may still be showing its
  alert). Wait for the first promise, or retry in a moment.

Check codes with `isIconError(error, "APP_NOT_ACTIVE")`. All codes: [Errors](../README.md#errors).

## `UNKNOWN_ICON` for an icon that is in my config

- The icon has no entry for this platform (for example only `ios`).
- The build is older than the config: run `npx expo prebuild --clean` and rebuild.
- Names are case-sensitive and must match the config key. With the `expo-alternate-app-icons`
  array config, names are converted to PascalCase (`"icon-a"` becomes `"IconA"`), the same way that
  package does it.

## Prebuild stops with an icon name error

Icon names become part of Android component and resource names and iOS asset names. Use letters,
digits and underscores, starting with a letter (`sunset`, `dark_mode`, `Icon2`). Two names that
differ only by case are rejected, and `default` is reserved.

## TypeScript: `IconName` is just `string`

Prebuild writes the icon-name union to `expo-dynamic-app-icon-env.d.ts` in your project root. Run
prebuild once, keep that file inside your `tsconfig.json` includes, and commit it. The location is
set by the `typesFile` option.

## Migrating from another package

- [From expo-alternate-app-icons](./migrate/from-expo-alternate-app-icons.md): change the package name; the config and
  function names stay the same.
- [From @mozzius/expo-dynamic-app-icon](./migrate/from-mozzius-expo-dynamic-app-icon.md): the same config object works.
- [All migration guides](./migrate/README.md)

Still stuck? Run `npx expo-dynamic-app-icon doctor --json` and
[open an issue](https://github.com/farisbasha/expo-dynamic-app-icon/issues) with its output, your
Expo SDK version and the device.
