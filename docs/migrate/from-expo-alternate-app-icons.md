# Migrate from `expo-alternate-app-icons`

This guide is for apps that use [`expo-alternate-app-icons`](https://github.com/pchalupa/expo-alternate-app-icons) (any version up to 11.0.0) and want to switch to `@howincodes/expo-dynamic-app-icon` 4.1 or newer.

Since 4.1 this package is a drop-in replacement: it accepts the same plugin config and exports the same functions with the same return values. **Switching is a change of package name.**

## The short version

```sh
npm uninstall expo-alternate-app-icons
npx expo install @howincodes/expo-dynamic-app-icon
```

Then replace the package name in two places:

```diff
 // app.json
-["expo-alternate-app-icons", [ ...your icons, unchanged... ]]
+["@howincodes/expo-dynamic-app-icon", [ ...your icons, unchanged... ]]
```

```diff
-import { setAlternateAppIcon, getAppIconName, resetAppIcon, supportsAlternateIcons } from "expo-alternate-app-icons";
+import { setAlternateAppIcon, getAppIconName, resetAppIcon, supportsAlternateIcons } from "@howincodes/expo-dynamic-app-icon";
```

One command does both in a git repository (macOS `sed`; on Linux drop the `''` after `-i`):

```sh
git grep -l --untracked expo-alternate-app-icons -- ':!*lock*' | xargs sed -i '' 's#expo-alternate-app-icons#@howincodes/expo-dynamic-app-icon#g'
```

Rebuild the native app: `npx expo prebuild --clean`, then `npx expo run:ios` / `run:android` or an EAS build. A JavaScript reload is not enough, because the native module changed.

Check the setup with `npx expo-dynamic-app-icon doctor`.

## What stays the same

| | `expo-alternate-app-icons` | This package (4.1+) |
| --- | --- | --- |
| Plugin options | Array of `{ name, ios, android }`, or of image paths | Accepted as they are. Names get the same PascalCase conversion (`"icon-a"` becomes `"IconA"`). |
| `supportsAlternateIcons` | `boolean` constant | Same |
| `setAlternateAppIcon(name \| null)` | `Promise<string \| null>`, `null` for the primary icon | Same. `"Default"` also means the primary icon. |
| `getAppIconName()` | Synchronous, `string \| null` | Same. On iOS it reads a value cached on the main thread. |
| `resetAppIcon()` | `Promise<void>` | Same |
| Android timing | Switches at once | Same for these functions (`apply: "now"`). Pass `{ apply: "background" }` as a second argument to wait until the user leaves the app. |
| Android alias names | `.MainActivity<Name>` | Same names, so users keep the icon they picked |
| iOS dark and tinted variants | `ios: { light, dark, tinted }` | Same (here `dark` and `tinted` are optional) |
| Android adaptive icon | `android: { foregroundImage, backgroundColor, backgroundImage?, monochromeImage? }` | Same. Without a background, both make a legacy icon from `foregroundImage`. |

## What you gain

- **A repaired launcher after the update.** `expo-alternate-app-icons` 8.0.0 and older disabled `MainActivity` when a user picked an icon. Later versions stopped doing that but do not repair apps that already did it (reported in [#278](https://github.com/pchalupa/expo-alternate-app-icons/issues/278)). This package re-enables `MainActivity` after the update installs (when Android delivers `MY_PACKAGE_REPLACED`, usually within a second, or at the first launch if the user opens the app first), keeps the picked icon and leaves one launcher entry. CI checks exactly this on an Android emulator ([migration workflow](../../.github/workflows/migration.yml)).
- **iOS reads on the main thread.** `getAppIconName()` and `supportsAlternateIcons` never read `UIApplication` off the main thread (the Main Thread Checker warning in [#288](https://github.com/pchalupa/expo-alternate-app-icons/issues/288)).
- **Liquid Glass `.icon` alternates** (Icon Composer, iOS 26), asked for in [#187](https://github.com/pchalupa/expo-alternate-app-icons/issues/187), [#274](https://github.com/pchalupa/expo-alternate-app-icons/issues/274) and [#277](https://github.com/pchalupa/expo-alternate-app-icons/issues/277).
- **Per-icon Android launcher label** (`label`), asked for in [#192](https://github.com/pchalupa/expo-alternate-app-icons/issues/192).
- **Transparent iOS icons are flattened onto white** at prebuild instead of being shipped as they are.
- **State and events** (`getIconState()`, `addIconChangeListener()`), typed errors (`IconError` with a `code`), `getAvailableIcons()`, a `useAppIcon()` hook, a headless `useAppIconPicker()`, a ready-made `<AppIconPicker />`, icon schedules, web favicon switching, a Jest mock and the `doctor` / `generate` CLI.
- **Expo SDK 52 to 59**, tested in CI (59 is a pre-release).

## Differences to know about

- **Errors.** `setAlternateAppIcon` rejects with an `IconError` (`error.code` is `UNKNOWN_ICON`, `NOT_SUPPORTED`, `APP_NOT_ACTIVE`, ...). On Android `expo-alternate-app-icons` logs most failures and resolves anyway.
- **Icon names are stricter** after the PascalCase conversion: letters, digits and `_`, starting with a letter. `Default` is reserved in both packages.
- **Generated types.** Prebuild writes `expo-dynamic-app-icon-env.d.ts` to your project (not into `node_modules`), so `setAlternateAppIcon("Typo")` fails type checking. Commit it.
- **iOS asset names.** Alternate icon sets are named `AppIcon-<Name>` here and `<Name>` in `expo-alternate-app-icons`. After the update iOS can no longer find the old set; a user who had picked an icon on iOS may see the primary icon until the app sets an icon again. Calling `setAlternateAppIcon(getAppIconName())` once after the update restores it (iOS shows its usual alert).
- **Committed native folders.** If you keep `ios/` and `android/` in git, run `prebuild --clean`, or old alias entries and icon sets can stay behind.
- **Expo Go.** The native module is missing there: calls do nothing, log one warning, and `supportsAlternateIcons` is `false`.

## Moving to the native API later (optional)

The compatible names are a permanent part of the API. When you want more control, the native names are:

| Compatible | Native |
| --- | --- |
| `supportsAlternateIcons` | `isSupported()`, re-checked on every call |
| `setAlternateAppIcon(name)` | `setAppIcon(name, { apply })`: resolves `"DEFAULT"` instead of `null`; `apply` defaults to `"background"` |
| `getAppIconName()` | `getAppIconSync()` (`"DEFAULT"` instead of `null`), or `await getAppIcon()` |
| `resetAppIcon()` | `setAppIcon(null)` |
| Array config | `{ "icons": { "IconA": { "ios": ..., "android": ... } } }`, which also takes `ios.allowSilent`, `android.retiredIcons`, `android.followSystemTheme`, `previews` and `typesFile` |
