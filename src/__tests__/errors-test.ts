import { IconError, isIconError, toIconError } from "../errors";

describe("IconError", () => {
  it("sets the name and code", () => {
    const error = new IconError("UNKNOWN_ICON", "No such icon");
    expect(error.name).toBe("IconError");
    expect(error.code).toBe("UNKNOWN_ICON");
    expect(error.message).toBe("No such icon");
    expect(error).toBeInstanceOf(Error);
  });

  it("sets cause only when it is passed", () => {
    const without = new IconError("NOT_SUPPORTED", "Unsupported");
    expect("cause" in without).toBe(false);

    const original = new Error("native boom");
    const withCause = new IconError("IOS_FAILED", "Native failed", {
      cause: original,
    });
    expect(withCause.cause).toBe(original);
  });
});

describe("isIconError", () => {
  it("matches any IconError without a code argument", () => {
    const error = new IconError("WEB_FAILED", "nope");
    expect(isIconError(error)).toBe(true);
  });

  it("matches the exact code when one is given", () => {
    const error = new IconError("WEB_FAILED", "nope");
    expect(isIconError(error, "WEB_FAILED")).toBe(true);
    expect(isIconError(error, "UNKNOWN_ICON")).toBe(false);
  });

  it("rejects a plain Error and non-errors", () => {
    expect(isIconError(new Error("plain"))).toBe(false);
    expect(isIconError(null)).toBe(false);
    expect(isIconError(undefined)).toBe(false);
    expect(isIconError("WEB_FAILED")).toBe(false);
    expect(isIconError(42)).toBe(false);
  });
});

describe("toIconError", () => {
  it("returns an existing IconError unchanged", () => {
    const error = new IconError("ANDROID_FAILED", "nope");
    expect(toIconError(error, "UNKNOWN_ICON")).toBe(error);
  });

  it("reuses a known code and message from the raw error", () => {
    const error = toIconError(
      { code: "NOT_CONFIGURED", message: "no icons" },
      "UNKNOWN_ICON",
    );
    expect(error).toBeInstanceOf(IconError);
    expect(error.code).toBe("NOT_CONFIGURED");
    expect(error.message).toBe("no icons");
    expect(error.cause).toEqual({
      code: "NOT_CONFIGURED",
      message: "no icons",
    });
  });

  it("falls back for unknown codes and non-object errors", () => {
    const error = toIconError(
      { code: "NOPE", message: "weird" },
      "INVALID_ARGUMENT",
    );
    expect(error.code).toBe("INVALID_ARGUMENT");
    expect(error.message).toBe("weird");

    const thrown = toIconError("boom", "IOS_FAILED");
    expect(thrown.code).toBe("IOS_FAILED");
    expect(thrown.message).toBe("boom");
  });
});
