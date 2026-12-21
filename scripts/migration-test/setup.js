// Points the smoke app at one icon library for the migration test.
// Usage: node setup.js <appDir> <expo-alternate-app-icons|@howincodes/expo-dynamic-app-icon>
// Both builds use the same expo-alternate-app-icons style plugin config (an
// array with PascalCase names), so only the package name changes, as in a
// real switch.
const fs = require("fs");
const path = require("path");

const [appDir, lib] = process.argv.slice(2);
const app = path.resolve(appDir);
const repo = path.resolve(__dirname, "../..");

const assets = path.join(app, "assets", "alt");
fs.mkdirSync(assets, { recursive: true });
for (const file of ["ios-light.png", "android-foreground.png"]) {
  fs.copyFileSync(path.join(repo, "example/assets/icons/christmas", file), path.join(assets, file));
}

const appJsonPath = path.join(app, "app.json");
const appJson = JSON.parse(fs.readFileSync(appJsonPath, "utf8"));
appJson.expo.scheme = "iconsmoke";
appJson.expo.ios = { ...appJson.expo.ios, bundleIdentifier: "dev.example.iconsmoke" };
appJson.expo.android = { ...appJson.expo.android, package: "dev.example.iconsmoke" };
appJson.expo.plugins = [
  [
    lib,
    [
      {
        name: "IconA",
        ios: "./assets/alt/ios-light.png",
        android: { foregroundImage: "./assets/alt/android-foreground.png", backgroundColor: "#14213D" },
      },
    ],
  ],
];
fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2));

fs.writeFileSync(
  path.join(app, "App.tsx"),
  `import { useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";
import { getAppIconName, setAlternateAppIcon } from "${lib}";

const LIB = "${lib}";

function handle(url: string | null) {
  if (!url) return;
  console.log("ICONSMOKE url=" + url);
  const match = /set\\/(\\w+)/.exec(url);
  if (match) {
    setAlternateAppIcon(match[1]).then(
      (r) => console.log("ICONSMOKE set=" + r),
      (e) => console.log("ICONSMOKE set-error=" + e),
    );
  }
}

export default function App() {
  const [name] = useState(() => getAppIconName());
  useEffect(() => {
    console.log("ICONSMOKE lib=" + LIB + " name=" + name);
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener("url", (e) => handle(e.url));
    return () => sub.remove();
  }, [name]);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text>{LIB}: {String(name)}</Text>
    </View>
  );
}
`,
);
console.log("migration app set up for " + lib);
