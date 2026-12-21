import type { AppIconName, IconName, SetAppIconOptions } from "./types";

/** What the compatibility layer needs from an entry point (native, web or mock). */
export interface CompatCore {
  setAppIcon(
    name: IconName | "DEFAULT" | null,
    options?: SetAppIconOptions,
  ): Promise<AppIconName>;
  getAppIconSync(): AppIconName;
  isSupported(): boolean;
}

/** A name accepted by {@link CompatApi.setAlternateAppIcon}: an icon, or `null` / `"Default"` / `"DEFAULT"` for the primary icon. */
export type AlternateIconInput = IconName | "Default" | "DEFAULT" | null;

export interface CompatApi {
  setAlternateAppIcon(
    name: AlternateIconInput,
    options?: SetAppIconOptions,
  ): Promise<IconName | null>;
  getAppIconName(): IconName | null;
  resetAppIcon(options?: SetAppIconOptions): Promise<void>;
}

function toTarget(name: AlternateIconInput): IconName | null {
  if (name === null || name === undefined) return null;
  if (name === "Default" || name === "DEFAULT") return null;
  return name as IconName;
}

function toNullable(name: AppIconName): IconName | null {
  return name === "DEFAULT" ? null : (name as IconName);
}

/**
 * The function names and return values of `expo-alternate-app-icons`, on top
 * of this package's core. `setAlternateAppIcon` applies Android changes at
 * once (`apply: "now"`) like that package does, and so does `resetAppIcon`;
 * pass `{ apply: "background" }` to wait until the user leaves the app.
 */
export function createCompat(core: CompatCore): CompatApi {
  return {
    async setAlternateAppIcon(name, options) {
      const result = await core.setAppIcon(toTarget(name), {
        apply: "now",
        ...options,
      });
      return toNullable(result);
    },
    getAppIconName() {
      return toNullable(core.getAppIconSync());
    },
    async resetAppIcon(options) {
      await core.setAppIcon(null, { apply: "now", ...options });
    },
  };
}
