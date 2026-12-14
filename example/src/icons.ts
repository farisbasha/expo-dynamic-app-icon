import {
  type AppIconName,
  type AppIconPickerIcon,
  getAvailableIcons,
  getIconPreview,
  humanizeIconName,
  type IconName,
} from "@howincodes/expo-dynamic-app-icon";
import { type ImageSourcePropType, Platform } from "react-native";

// Registers the previews the plugin rendered at prebuild (getIconPreview).
import "../expo-dynamic-app-icon-previews";

/**
 * Fallback previews, used when the generated module has no entry: a 192px
 * `preview.png` next to each icon, plus flat renders of the Liquid Glass
 * (.icon) alternates. Icons without
 * an entry (for example one added later) still show up, with the picker's
 * neutral tile.
 */
const PREVIEWS: Record<string, ImageSourcePropType> = {
  DEFAULT: require("../assets/icons/default/preview.png"),
  light: require("../assets/icons/light/preview.png"),
  dark: require("../assets/icons/dark/preview.png"),
  themed: require("../assets/icons/themed/preview.png"),
  christmas: require("../assets/icons/christmas/preview.png"),
  diwali: require("../assets/icons/diwali/preview.png"),
  eid: require("../assets/icons/eid/preview.png"),
  lunarNewYear: require("../assets/icons/lunarNewYear/preview.png"),
  halloween: require("../assets/icons/halloween/preview.png"),
  holi: require("../assets/icons/holi/preview.png"),
  valentine: require("../assets/icons/valentine/preview.png"),
  glass: require("../assets/icons/previews/glass.png"),
  glassNight: require("../assets/icons/previews/glassNight.png"),
  iosOnly: require("../assets/icons/iosOnly/preview.png"),
  androidOnly: require("../assets/icons/androidOnly/preview.png"),
};

/** Pipkin, the example's mascot, in every look: day and night, seven festivals, two Liquid Glass icons. */
const LABELS: Record<string, string> = {
  light: "Day",
  dark: "Night",
  themed: "Themed",
  christmas: "Christmas",
  diwali: "Diwali",
  eid: "Eid",
  lunarNewYear: "Lunar New Year",
  halloween: "Halloween",
  holi: "Holi",
  valentine: "Valentine's",
  glass: "Glass",
  glassNight: "Glass Night",
  iosOnly: "Graphite",
  androidOnly: "Tide",
};

const FESTIVALS = ["christmas", "diwali", "eid", "lunarNewYear", "halloween", "holi", "valentine"];

/** Names configured for this platform in example/app.json, used when the native module is missing. */
const CONFIGURED: string[] =
  Platform.OS === "android"
    ? ["light", "dark", "themed", ...FESTIVALS, "androidOnly"]
    : ["light", "dark", "themed", ...FESTIVALS, "glass", "glassNight", "iosOnly"];

/** Icon names built into this binary, or the configured ones when the module is missing (Expo Go, web). */
export function listIconNames(): IconName[] {
  const available = getAvailableIcons();
  return (available.length > 0 ? available : CONFIGURED) as IconName[];
}

export function iconLabel(name: string): string {
  if (name === "DEFAULT") return "Default";
  return LABELS[name] ?? humanizeIconName(name);
}

export function iconPreview(name: string): ImageSourcePropType | undefined {
  return getIconPreview(name as AppIconName) ?? PREVIEWS[name];
}

/** The primary icon's tile in the picker. */
export const defaultIcon = { label: "Default", preview: iconPreview("DEFAULT") };

export function pickerIcons(): AppIconPickerIcon[] {
  return listIconNames().map((name) => ({
    name,
    label: iconLabel(name),
    preview: iconPreview(name),
  }));
}
