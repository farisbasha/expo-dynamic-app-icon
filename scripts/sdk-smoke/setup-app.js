// Turns a fresh `create-expo-app` project into a smoke test for this package:
// two alternate icons from the example app, written in the plugin form given
// as the second argument ("object", or "array" for the expo-alternate-app-icons
// form), and an App.tsx that calls every public function so `tsc` checks the
// types against that SDK's React Native.
// With SMOKE_GLASS=1 it also adds "Glass", an iOS-only Liquid Glass alternate
// from the example's Icon Composer .icon folder (needs Xcode 26.4 or newer).
// Usage: [SMOKE_GLASS=1] [SMOKE_COCOAPODS=1] node setup-app.js <appDir> <object|array>
const fs = require("fs");
const path = require("path");

const [appDir, form = "object"] = process.argv.slice(2);
if (!appDir) throw new Error("usage: setup-app.js <appDir> <object|array>");
const repo = path.resolve(__dirname, "../..");
const app = path.resolve(appDir);

const assets = path.join(app, "assets", "alt");
fs.mkdirSync(assets, { recursive: true });
for (const name of ["christmas", "diwali"]) {
  for (const file of ["ios-light.png", "ios-dark.png", "ios-tinted.png", "android-foreground.png", "android-monochrome.png"]) {
    fs.copyFileSync(
      path.join(repo, "example/assets/icons", name, file),
      path.join(assets, `${name}-${file}`),
    );
  }
}
const glass = process.env.SMOKE_GLASS === "1";
if (glass) {
  fs.cpSync(path.join(repo, "example/assets/icons/glass.icon"), path.join(assets, "glass.icon"), {
    recursive: true,
  });
}
const glassPath = "./assets/alt/glass.icon";
const ios = (name) => ({
  light: `./assets/alt/${name}-ios-light.png`,
  dark: `./assets/alt/${name}-ios-dark.png`,
  tinted: `./assets/alt/${name}-ios-tinted.png`,
});
const android = (name) => ({
  foregroundImage: `./assets/alt/${name}-android-foreground.png`,
  backgroundColor: "#14213D",
  monochromeImage: `./assets/alt/${name}-android-monochrome.png`,
});

const options =
  form === "array"
    ? [
        { name: "christmas", ios: ios("christmas"), android: android("christmas") },
        { name: "diwali-night", ios: ios("diwali"), android: android("diwali") },
        ...(glass ? [{ name: "glass", ios: glassPath }] : []),
      ]
    : {
        icons: {
          Christmas: { ios: ios("christmas"), android: android("christmas") },
          DiwaliNight: { ios: ios("diwali"), android: android("diwali") },
          ...(glass ? { Glass: { ios: { icon: glassPath } } } : {}),
        },
      };

const appJsonPath = path.join(app, "app.json");
const appJson = JSON.parse(fs.readFileSync(appJsonPath, "utf8"));
appJson.expo.ios = { ...appJson.expo.ios, bundleIdentifier: "dev.example.iconsmoke" };
// SMOKE_COCOAPODS=1: build iOS with CocoaPods even where the template picks
// Swift Package Manager (SDK 59), as an app upgraded from an older SDK does.
if (process.env.SMOKE_COCOAPODS === "1") appJson.expo.ios.useCocoaPods = true;
appJson.expo.android = { ...appJson.expo.android, package: "dev.example.iconsmoke" };
appJson.expo.scheme = "iconsmoke";
appJson.expo.plugins = [...(appJson.expo.plugins || []), ["@howincodes/expo-dynamic-app-icon", options]];
fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2));

fs.writeFileSync(
  path.join(app, "App.tsx"),
  `import { useEffect } from "react";
import { Text, View } from "react-native";
import {
  addIconChangeListener,
  getAppIcon,
  getAppIconName,
  getAppIconSync,
  getAvailableIcons,
  getIconState,
  isSupported,
  resetAppIcon,
  setAlternateAppIcon,
  setAppIcon,
  supportsAlternateIcons,
  useAppIcon,
} from "@howincodes/expo-dynamic-app-icon";

export default function App() {
  const { selected } = useAppIcon();
  useEffect(() => {
    const sub = addIconChangeListener(() => {});
    void (async () => {
      if (!isSupported() || !supportsAlternateIcons) return;
      await setAppIcon("Christmas", { apply: "background" });
      const name: string | null = await setAlternateAppIcon("DiwaliNight");
      await resetAppIcon();
      await getAppIcon();
      await getIconState();
      getAvailableIcons();
      const now: string | null = getAppIconName();
      getAppIconSync();
      console.log(name, now);
    })();
    return () => sub.remove();
  }, []);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text>{selected}</Text>
    </View>
  );
}
`,
);
console.log(`Smoke app ready (${form} form${glass ? ", with a .icon alternate" : ""}) in ${app}`);
