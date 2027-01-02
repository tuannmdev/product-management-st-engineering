import { act, renderHook } from "@testing-library/react";

import { useDebounce } from "../use-debounce";

describe("useDebounce", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the latest value only after the delay", () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 400), {
      initialProps: { value: "t" },
    });

    rerender({ value: "te" });
    rerender({ value: "tee" });
    act(() => {
      vi.advanceTimersByTime(399);
    });
    expect(result.current).toBe("t");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe("tee");
  });

  it("restarts the delay on every change", () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 400), {
      initialProps: { value: 1 },
    });

    rerender({ value: 2 });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    rerender({ value: 3 });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current).toBe(1);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current).toBe(3);
  });
});
