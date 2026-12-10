import {
  __resetIconPreviewsForTests,
  addIconPreviewsListener,
  getIconPreview,
  getIconPreviews,
  registerIconPreviews,
} from "../previews";
import type { IconPreviews } from "../types";

// Previews are image sources; plain numbers stand in for `require`d PNGs.
const RED = 1;
const BLUE = 2;
const PRIMARY = 3;

beforeEach(() => {
  __resetIconPreviewsForTests();
});

test("a listener that removes itself during a notification does not stop the others", () => {
  const calls: string[] = [];
  const first = addIconPreviewsListener(() => {
    calls.push("first");
    first.remove();
  });
  addIconPreviewsListener(() => calls.push("second"));

  registerIconPreviews({ red: RED } as IconPreviews);
  expect(calls).toEqual(["first", "second"]);

  registerIconPreviews({ blue: BLUE } as IconPreviews);
  expect(calls).toEqual(["first", "second", "second"]);
});

test("a listener removed by another during a notification still gets that notification", () => {
  // registerIconPreviews loops over a copy of the listeners, so this round is not cut short.
  const second = jest.fn();
  addIconPreviewsListener(() => subscription.remove());
  const subscription = addIconPreviewsListener(second);

  registerIconPreviews({ red: RED } as IconPreviews);
  expect(second).toHaveBeenCalledTimes(1);

  registerIconPreviews({ blue: BLUE } as IconPreviews);
  expect(second).toHaveBeenCalledTimes(1);
});

test("calling remove() twice is harmless", () => {
  const listener = jest.fn();
  const subscription = addIconPreviewsListener(listener);
  subscription.remove();
  expect(() => subscription.remove()).not.toThrow();

  registerIconPreviews({ red: RED } as IconPreviews);
  expect(listener).not.toHaveBeenCalled();
});

test("the reset helper clears both the previews and the listeners", () => {
  const listener = jest.fn();
  addIconPreviewsListener(listener);
  registerIconPreviews({ red: RED } as IconPreviews);
  expect(listener).toHaveBeenCalledTimes(1);

  __resetIconPreviewsForTests();
  expect(getIconPreviews()).toEqual({});
  expect(getIconPreview("red" as never)).toBeUndefined();

  registerIconPreviews({ blue: BLUE } as IconPreviews);
  expect(listener).toHaveBeenCalledTimes(1);
});

test('getIconPreview(null) and getIconPreview("DEFAULT") return the same entry', () => {
  registerIconPreviews({ DEFAULT: PRIMARY, red: RED } as IconPreviews);
  expect(getIconPreview(null)).toBe(PRIMARY);
  expect(getIconPreview("DEFAULT")).toBe(PRIMARY);
  expect(getIconPreview(null)).toBe(getIconPreview("DEFAULT"));
});
