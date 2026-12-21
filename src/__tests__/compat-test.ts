// The drop-in API named like expo-alternate-app-icons, on the native entry.
// The React layer (hooks, picker, schedules) has its own tests under the React Native preset (npm run test:ui).
jest.mock("../extras", () => ({}));
jest.mock("../mockExtras", () => ({}));

const mockNative: Record<string, jest.Mock | undefined> = {
  setAppIcon: jest.fn(),
  getAppIcon: jest.fn(),
  getAppIconSync: jest.fn(() => "DEFAULT"),
  getIconState: jest.fn(),
  getAvailableIcons: jest.fn(() => ["IconA"]),
  isSupported: jest.fn(() => true),
  addListener: jest.fn(() => ({ remove() {} })),
};
let mockNativeAvailable = true;
const mockPlatform = { OS: "android" };
jest.mock("react-native", () => ({ Platform: mockPlatform }));
jest.mock("expo-modules-core", () => ({
  NativeModule: class {},
  requireOptionalNativeModule: () => (mockNativeAvailable ? mockNative : null),
}));

function load(): typeof import("../index") {
  let mod: typeof import("../index");
  jest.isolateModules(() => {
    mod = require("../index");
  });
  return mod!;
}

let warn: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  mockNativeAvailable = true;
  mockPlatform.OS = "android";
  mockNative.getAppIconSync = jest.fn(() => "DEFAULT");
  warn = jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("setAlternateAppIcon", () => {
  it("applies at once on Android and resolves the name", async () => {
    mockNative.setAppIcon!.mockResolvedValue("IconA");
    const { setAlternateAppIcon } = load();
    await expect(setAlternateAppIcon("IconA")).resolves.toBe("IconA");
    expect(mockNative.setAppIcon).toHaveBeenCalledWith(
      "IconA",
      "now",
      true,
      false,
    );
  });

  it("maps null, Default and DEFAULT to the primary icon and resolves null", async () => {
    mockNative.setAppIcon!.mockResolvedValue("DEFAULT");
    const { setAlternateAppIcon } = load();
    for (const name of [null, "Default", "DEFAULT"] as const) {
      await expect(setAlternateAppIcon(name)).resolves.toBeNull();
    }
    expect(mockNative.setAppIcon).toHaveBeenCalledTimes(3);
    for (const call of mockNative.setAppIcon!.mock.calls) {
      expect(call[0]).toBeNull();
    }
  });

  it("lets the caller choose the Android timing", async () => {
    mockNative.setAppIcon!.mockResolvedValue("IconA");
    const { setAlternateAppIcon } = load();
    await setAlternateAppIcon("IconA", { apply: "background" });
    expect(mockNative.setAppIcon).toHaveBeenCalledWith(
      "IconA",
      "background",
      true,
      false,
    );
  });

  it("rejects with an IconError", async () => {
    mockNative.setAppIcon!.mockRejectedValue(
      Object.assign(new Error("nope"), { code: "UNKNOWN_ICON" }),
    );
    const { setAlternateAppIcon, isIconError } = load();
    const error = await setAlternateAppIcon("Nope").catch((e) => e);
    expect(isIconError(error, "UNKNOWN_ICON")).toBe(true);
  });
});

describe("resetAppIcon", () => {
  it("switches to the primary icon at once and resolves undefined", async () => {
    mockNative.setAppIcon!.mockResolvedValue("DEFAULT");
    const { resetAppIcon } = load();
    await expect(resetAppIcon()).resolves.toBeUndefined();
    expect(mockNative.setAppIcon).toHaveBeenCalledWith(
      null,
      "now",
      true,
      false,
    );
  });
});

describe("getAppIconName and getAppIconSync", () => {
  it("reads synchronously; null and DEFAULT for the primary icon", () => {
    const { getAppIconName, getAppIconSync } = load();
    expect(getAppIconName()).toBeNull();
    expect(getAppIconSync()).toBe("DEFAULT");
    mockNative.getAppIconSync!.mockReturnValue("IconA");
    expect(getAppIconName()).toBe("IconA");
    expect(getAppIconSync()).toBe("IconA");
  });

  it("warns and returns the primary icon with a native module older than 4.1.0", () => {
    mockNative.getAppIconSync = undefined;
    const { getAppIconName, getAppIconSync } = load();
    expect(getAppIconSync()).toBe("DEFAULT");
    expect(getAppIconName()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toMatch(/4\.1\.0/);
  });

  it("returns the primary icon without the native module", () => {
    mockNativeAvailable = false;
    const { getAppIconName, supportsAlternateIcons } = load();
    expect(getAppIconName()).toBeNull();
    expect(supportsAlternateIcons).toBe(false);
  });
});

describe("supportsAlternateIcons", () => {
  it("is a boolean read once at load", () => {
    expect(load().supportsAlternateIcons).toBe(true);
    mockNative.isSupported!.mockReturnValue(false);
    expect(load().supportsAlternateIcons).toBe(false);
  });
});
