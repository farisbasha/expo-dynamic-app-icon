import { detectColor, formatBytes, painter, plural, symbols } from "../ui";

describe("terminal UI helpers", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1.0 KB"],
    [10239, "10.0 KB"],
    [10240, "10 KB"],
    [1048576, "1.0 MB"],
  ])("formats %i bytes as %s", (bytes, expected) => {
    expect(formatBytes(bytes)).toBe(expected);
  });

  it("pluralizes counts and supports a custom plural form", () => {
    expect(plural(1, "icon")).toBe("1 icon");
    expect(plural(2, "icon")).toBe("2 icons");
    expect(plural(2, "person", "people")).toBe("2 people");
  });

  it("provides matching Unicode and ASCII symbol sets", () => {
    const unicode = symbols(true);
    const ascii = symbols(false);

    expect(unicode).toEqual({
      ok: "✓",
      warn: "⚠",
      error: "✗",
      info: "ℹ",
      bullet: "•",
      arrow: "→",
    });
    expect(ascii).toEqual({
      ok: "v",
      warn: "!",
      error: "x",
      info: "i",
      bullet: "*",
      arrow: "->",
    });
    expect(Object.keys(unicode)).toEqual(Object.keys(ascii));
  });

  it("leaves text alone when painting is disabled", () => {
    const paint = painter(false);
    expect(paint.bold("text")).toBe("text");
    expect(paint.red("text")).toBe("text");
  });

  it("wraps text in the selected ANSI style when painting is enabled", () => {
    const paint = painter(true);
    expect(paint.bold("text")).toBe("\u001b[1mtext\u001b[22m");
    expect(paint.red("text")).toBe("\u001b[31mtext\u001b[39m");
  });

  it("handles color-disabling environment values", () => {
    expect(detectColor({ isTTY: true }, { TERM: "dumb" })).toBe(false);
    expect(detectColor({ isTTY: false }, { FORCE_COLOR: "0" })).toBe(false);
    expect(detectColor({ isTTY: true }, { NO_COLOR: "" })).toBe(true);
  });
});
