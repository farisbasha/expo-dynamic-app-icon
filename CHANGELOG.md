# Changelog

All notable changes to `@howincodes/expo-dynamic-app-icon` are listed here.

## 4.1.2 (2026-12-24)

### Fixed

- iOS, Swift Package Manager: prebuild now warns when `ios.allowSilent` is set in an app that builds iOS with Swift Package Manager (`ios.useCocoaPods: false`, which the Expo SDK 59 pre-release template sets for new apps). Expo generates this package's Swift package from the podspec without the Swift compilation condition that compiles in the alert-free API, so the option has no effect there and iOS shows the system alert. CocoaPods builds are unchanged. The warning says how to get the option back (`ios.useCocoaPods: true`).

### Docs

- [Troubleshooting](./docs/troubleshooting.md): `Cannot find native module 'ExpoDynamicAppIcon'` (a 3.x error), `expo-doctor` asking for `expo-modules-core`, Liquid Glass `.icon` alternates that do not build or have no preview, and `ios.allowSilent` with Swift Package Manager.

## 4.1.1 (2026-12-21)

Docs and CI only: no code changes.

### CI

- The Expo SDKs workflow builds every SDK from 52 to 58 on Android (54, 56 and 57 added). The README has an [Expo SDK support](./README.md#expo-sdk-support) table, and a unit test fails if it and the workflow matrix disagree.

### Docs

- [Troubleshooting](./docs/troubleshooting.md): the common problems by symptom (icon not changing on Android, app closing on a switch, deep links, two launcher icons after an update, cut-off or white-background icons, error codes), linked from the FAQ, `llms.txt` and `AGENTS.md`.
- [Icon assets](./docs/icon-assets.md#example-an-adaptive-icon-with-a-background-picture): an example of an adaptive Android icon with a `backgroundImage`, in both config forms.

## 4.1.0 (2026-12-21)

Additive release: nothing changes for existing code.

### Added

- **Drop-in API for `expo-alternate-app-icons`**: `supportsAlternateIcons`, `setAlternateAppIcon(name | null, options?)`, `getAppIconName()` and `resetAppIcon(options?)`, with the same return values (`null` for the primary icon). They switch Android at once (`apply: "now"`), like that package; pass `{ apply: "background" }` to wait until the user leaves the app. Also exported from the Jest mock and on web.
- **The `expo-alternate-app-icons` plugin config**: an array of `{ name, ios, android }` or of image paths. Names are converted to PascalCase exactly as that package does, so Android alias names, and the icon users picked, stay the same. Switching packages is a change of package name.
- `getAppIconSync()`: the current icon, synchronously (`"DEFAULT"` for the primary icon). A drop-in for the synchronous `getAppIcon()` of `@mozzius/expo-dynamic-app-icon`.
- Expo SDK 52 support. The peer range is now `expo >= 52`.

### Fixed

- iOS: the current icon is read on the main thread only, and cached for the synchronous getter.
- iOS: switching to an icon is no longer skipped when iOS still reports an icon name from another package (one without the `AppIcon-` prefix) that matches the requested name.

### Tests and CI

- New workflow `Expo SDKs`: fresh apps from the official templates on Expo SDK 52, 53, 55 and 58 install the packed package, type-check a screen that calls every function, prebuild and build for Android; SDK 52 and 58 also build for the iOS simulator. It also runs weekly.
- New workflow `Migration from expo-alternate-app-icons`: on an Android emulator, an app built with `expo-alternate-app-icons` 8.0.0 picks an icon (which disables `MainActivity`), then an update built with this package is installed, for a normal update (three times; it waits up to 60 s for Android to deliver `MY_PACKAGE_REPLACED`, which took up to 13 s right after boot) and for a force-stopped app (repaired at the first launch). Checks the user keeps the icon, has one launcher entry, and that deep links open the app.
- Unit tests for the compatible API, the array config and the PascalCase conversion.

### Docs

- README: what sets the package apart, a comparison with `expo-alternate-app-icons` 11.0.0, and short migration sections for `expo-alternate-app-icons` and `@mozzius/expo-dynamic-app-icon`.
- The `expo-alternate-app-icons` migration guide is now a package-name change; the mozzius guide covers SDK 52 and `getAppIconSync()`.

## 4.0.4 (2026-12-14)

No code changes. This release ships the new README visuals to the npm page.

### Docs

- New example icons: Pipkin, an invented seedling mascot, in its everyday look, day and night, and seven festivals (Christmas, Diwali, Eid, Lunar New Year, Halloween, Holi, Valentine's Day). Each one has iOS light, dark and tinted images and Android foreground, background and monochrome layers; the two Liquid Glass `.icon` files are Pipkin too.
- README: an animated hero where Pipkin's icon switches through the festivals on a home screen, a how-it-works diagram drawn with the same icons, new screenshots from the iOS 26 simulator, and a new social preview.
- Example app: the Schedules tab is a festival calendar, with yearly rules for Valentine's Day, Halloween and Christmas and dated windows for Diwali, Lunar New Year, Eid and Holi.

### Tests

- Unit tests for `createPickerTheme` (#51), the CLI image helpers `crop` and `drawOver` (#52) and the native-state helpers in `src/shared.ts` (#53).

Thanks to @TariQMah and @mehmetalikaner for their contributions.

## 4.0.3 (2026-12-12)

No code changes. This release updates the README and package keywords on the npm page.

### Docs

- README: the opening line now says what the package does, on which platforms and with which Expo SDK; badges for weekly downloads, Expo SDK 53+, platforms and bundled types; a pointer to the migration guides right after Quick start.
- `package.json` keywords: the most-searched terms come first, plus `expo-alternate-app-icons`, `react-native-change-icon`, `app-icon-picker`, `change-icon` and `activity-alias`.

### Tests

- Unit tests for the CLI terminal UI helpers (#45).

Thanks to @bugs0000 for their first contribution.

## 4.0.2 (2026-12-12)

No code changes. This release ships the new docs to the npm page.

### Docs

- README: "Building with EAS Build" section (#27) and FAQ entries for the iOS alert and the Android delay (#38).
- New page on preparing icon images, with every size, transparency and safe-zone rule and the `doctor` code for each (#25).
- Picker docs: an Expo Router settings-screen recipe (#26).
- `llms.txt`: typed examples for switching icons and schedules (#39).

### Tests

- Direct unit tests for `IconError`/`isIconError`/`toIconError` (#24), the preview registry (#36), web icon configuration (#37) and the CLI plugin-config helpers (#44).

Thanks to @TariQMah, @Beehtrix, @Divyanshgupta2580, @DYYKARE, @dev-sarthi and @IzonIcy for their first contributions.

## 4.0.1 (2026-12-10)

### Fixes

- **Android: updating from 3.x with an alternate icon.** Until the app was opened once after the update, the launcher could show two icons and deep links failed. The repair now runs as soon as the update installs.

## 4.0.0 (2026-12-10)

4.0 rebuilds the Android side so the real `MainActivity` is never disabled, keeps pending changes across process death, rejects with typed errors, and adds Liquid Glass `.icon` alternates, Android themed icons, a state API, events, web favicons and a Jest mock. Installs upgraded from 3.x are repaired on first launch.

### Upgrading from 3.x

| Area | What changes | What you do |
| --- | --- | --- |
| Android launcher | The launcher entry moves from `MainActivity` to a new `<package>.MainActivityDefault` alias. Alternate aliases keep their 3.x names (`<package>.MainActivity<Key>`), so users keep the icon they picked. `MainActivity` stays enabled and keeps your deep links. | Run `npx expo prebuild --clean` (or rebuild with EAS). |
| First launch after the update | `MainActivity` is re-enabled before the first screen if 3.x disabled it. A duplicate launcher entry left by 3.x is removed the next time the user leaves the app, never in the foreground. | Nothing. |
| Errors | `setAppIcon` rejects with an `IconError` (`error.code`: `UNKNOWN_ICON`, `NOT_SUPPORTED`, `NOT_CONFIGURED`, `INVALID_ARGUMENT`, `APP_NOT_ACTIVE`, `ICON_CHANGE_IN_PROGRESS`, `IOS_FAILED`, `ANDROID_FAILED`, `WEB_FAILED`) instead of resolving `false`. | Wrap calls in `try`/`catch`. |
| Second argument | `setAppIcon(name, isInBackground)` becomes `setAppIcon(name, { apply })` with `apply: "background"` (default), `"nextLaunch"` or `"now"`. The boolean still works with a one-time deprecation warning; it no longer changes Android timing. | Switch to the options object. |
| iOS alert-free change | The private API is compiled in only when the plugin option `ios.allowSilent: true` is set. Otherwise only Apple's public API is used and the system alert shows. | Opt in only if you accept the App Review risk. |
| Android timing | The 5-second timer after `onPause` is replaced by "the app has no visible activity for 1.5 s". A pending change is stored on disk and applied even if the process was killed. | Nothing. |
| Typed icon names | Written to `expo-dynamic-app-icon-env.d.ts` in your project instead of into `node_modules`. | Commit the file. Make sure your `tsconfig.json` includes it (the Expo template's `**/*.ts` does). |
| Notification taps | `MainActivity` can be targeted directly again (for example Notifee `launchActivity: "com.yourapp.MainActivity"`). `NotificationLauncherActivity` still works. | Optional: drop the trampoline. |
| Renamed or removed icons | Android keeps component state by name. A user whose selected icon was removed, and whose default entry was disabled, can be left without a launcher icon. | List old names in `android.retiredIcons`. See the README. |
| Expo Go | Calls are a no-op with one warning instead of throwing. | Use `isSupported()` to hide the picker. |

### Breaking changes

- **Android launcher alias.** See the table above. The icon key `Default` (any case) was already reserved; 3.x apps that used it must rename it before upgrading.
- **`setAppIcon` rejects with `IconError`** instead of resolving `false`, and resolves with the selected icon name (`"DEFAULT"` for the primary icon).
- **iOS private API is opt-in at build time** (`ios.allowSilent`). The `isInBackground` argument is deprecated.
- **Typed names live in your project.** `IconName` comes from module augmentation of `DynamicAppIconRegistry` in the generated `expo-dynamic-app-icon-env.d.ts`; the shipped type is `string` until prebuild.
- **Icon names are validated at prebuild.** Names must start with a letter and use only letters, digits and underscores (`/^[A-Za-z][A-Za-z0-9_]*$/`). Names that differ only by letter case are rejected, and `default` (any case) is reserved. Prebuild stops with a message that says what to rename. Renaming an icon renames its Android alias; use `android.retiredIcons` for the old name.
- **The array form of the plugin options is rejected.** It never produced a working icon; pass an object of icons instead.
- **Android icon files are renamed and resized.** Single-image (legacy) icons are written as `ic_launcher_dynamic_<name>.png` at launcher sizes (48dp), and adaptive layers move from `drawable` to the `mipmap-*` density folders. Run `npx expo prebuild --clean` once after upgrading.
- **iOS tinted variants keep their transparency** instead of being flattened onto white.

### New

- `getIconState()` returns `{ current, pending, pendingApply, selected }`, so a picker can show the user's choice before Android applies it.
- `getAvailableIcons()` lists the icons built into the app (from manifest meta-data on Android and `Info.plist` on iOS). `isSupported()` tells whether switching works here.
- `addIconChangeListener()` reports `"pending"` (queued, replaced, cancelled) and `"applied"` changes.
- **Liquid Glass alternates (iOS 26):** `ios: { icon: "./assets/sun.icon" }` uses an Icon Composer file. Xcode 26.4+ builds it and generates the flat fallbacks for older iOS.
- **Android themed icons:** `monochromeImage` per icon (Android 13+, and auto-theming on Android 16 QPR2+), `backgroundImage` as an alternative to `backgroundColor`, density-specific layers, round icons and API 24-25 fallbacks.
- **Per-icon Android `label`** shown under the launcher icon while that icon is active.
- **Plugin options form** `{ icons, ios: { allowSilent }, android: { retiredIcons, moveShortcuts, followSystemTheme }, typesFile, previews }`. The plain map of icons still works.
- **Shortcuts:** dynamic and pinned shortcuts are moved to the new launcher entry on a switch (opt out with `android.moveShortcuts: false`); static shortcuts are copied to every alias.
- **Web:** `configureWebIcons()` plus `setAppIcon` switch the page's favicon and apple-touch-icon, and remember the choice.
- **Jest mock:** `jest.mock("@howincodes/expo-dynamic-app-icon", () => require("@howincodes/expo-dynamic-app-icon/jest"))`.
- **Android follows the system theme:** `android.followSystemTheme: { light?, dark }` in the plugin config, or `setThemeIcons({ light, dark } | null)` at runtime. The matching icon is queued on a theme change and applied when the user leaves the app. `setAppIcon` turns following off unless it passes `keepFollowingTheme: true`; `getIconState().followingTheme` shows the setting. iOS and web resolve `null` (iOS 18+ switches dark and tinted variants itself).
- **Picker previews:** prebuild renders a PNG of every icon into `.expo-dynamic-app-icon/previews/` and writes `expo-dynamic-app-icon-previews.ts`, which registers them; `getIconPreview(name)` returns them. Per-icon `preview` image to override, `previews: false` to opt out. `doctor` reports missing or stale previews.
- **React layer:** `useAppIcon()` (state, available icons, `setIcon`), `<AppIconPicker />` (grid, list or horizontal layout, render slots, theme tokens per colour scheme, per-part `styles`, compound parts `AppIconPicker.Root`/`.Item`/`.Preview`/`.Ring`/`.Badge`/`.Label`/`.PendingNote`), and the headless `useAppIconPicker()` with `onBeforeChange` to cancel or confirm a change (paywalls, confirm dialogs). The picker uses generated previews for icons without their own. `onChange` receives `(name, item)`.
- **Schedules:** `resolveIconSchedule`, `applyIconSchedule` and `useIconSchedule` for date-ranged icons (seasonal, events), evaluated on the device.
- **CLI:** `doctor` and `generate` (see [docs/cli.md](./docs/cli.md)) understand all of the above.

### Fixes

- Icons without an `android` entry no longer get an Android `activity-alias` pointing at a missing image, which broke the Android build. Icons without an `ios` entry are no longer listed as iOS alternate icons.
- iOS build settings are written only to the main app target. Widget, notification and other extension targets are left alone, and a custom primary icon name is kept.
- Files from renamed or removed icons are cleaned up on the next prebuild (Android resources with this plugin's prefixes, and `AppIcon-*` asset sets this plugin created).
- Typed icon names are generated without ever failing the config: a write error only warns.
- Android: `setAppIcon` with a name that has no Android icon now rejects with `UNKNOWN_ICON` instead of reporting success and doing nothing.
- Android: a pending icon change is no longer applied while the activity is only being recreated for a configuration change (rotation, locale, font scale).
- iOS: the alert-free path (when compiled in) is used only when UIKit actually responds to the private selector; otherwise the public API is used.
- iOS: the promise settles on the main thread after UIKit's completion handler, which runs only after the user dismisses the system alert.
- Android: the component names come from the manifest, so `applicationIdSuffix` and product flavors work.
- iOS: `getAppIcon` strips only the leading `AppIcon-` prefix.
- Includes the Android `NotificationLauncherActivity` for notification taps (#16) and the optional `expo-modules-core` peer dependency (#13), which were not in a published release yet.

### Packaging

- Added the MIT `LICENSE` file.
- The config plugin loads its API from `expo/config-plugins` (falling back to `@expo/config-plugins`), so it no longer depends on hoisted packages.
- Removed the unused `xcode` dependency.
- The published package contains only built files; tests and TypeScript build info are excluded.
- Repository, issues and homepage links point to `github.com/farisbasha/expo-dynamic-app-icon`.
- Added Jest tests for the config plugin, GitHub Actions CI (lint, typecheck, test, build, package contents check) and Dependabot.

## 3.0.2

- Android: keep the app name on the launcher after an icon change (#10, #11).

## 3.0.0

- Expo SDK 53+ support, async `setAppIcon` / `getAppIcon`, Android crash and reset fixes, adaptive icon support.
