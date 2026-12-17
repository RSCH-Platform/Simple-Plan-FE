import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useChartTooltip } from "../../hooks/useChartTooltip";
import type { PointerEvent, FocusEvent } from "react";

describe("chart tooltip", () => {
  it("exposes accessible details and tracks pointer position until hidden", () => {
    const { result } = renderHook(() => useChartTooltip());
    const data = { title: "Open", count: 1200, percentage: 25 };
    expect(result.current.tooltip).toBeNull();
    expect(result.current.bind("open", data)["aria-label"]).toBe(
      "Open, Jumlah: 1.200, Persentase: 25%",
    );
    act(() =>
      result.current
        .bind("open", data)
        .onPointerEnter({
          pointerType: "mouse",
          clientX: 30,
          clientY: 40,
        } as PointerEvent<Element>),
    );
    expect(result.current.tooltip).toMatchObject({ title: "Open", x: 30, y: 40 });
    expect(result.current.activeKey).toBe("open");
    act(() =>
      result.current
        .bind("open", data)
        .onPointerMove({ pointerType: "mouse", clientX: 50, clientY: 60 } as PointerEvent<Element>),
    );
    expect(result.current.tooltip?.x).toBe(50);
    act(() =>
      result.current
        .bind("open", data)
        .onPointerLeave({ pointerType: "mouse" } as PointerEvent<Element>),
    );
    expect(result.current.tooltip).toBeNull();
  });
  it("shows touch on release and closes on Escape", () => {
    const { result } = renderHook(() => useChartTooltip());
    const data = { title: "Done", count: 0 };
    act(() =>
      result.current
        .bind("done", data)
        .onPointerEnter({ pointerType: "touch" } as PointerEvent<Element>),
    );
    expect(result.current.tooltip).toBeNull();
    act(() =>
      result.current
        .bind("done", data)
        .onPointerUp({ pointerType: "touch", clientX: 3, clientY: 4 } as PointerEvent<Element>),
    );
    expect(result.current.activeKey).toBe("done");
    act(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(result.current.tooltip).toBeNull();
  });
  it("positions keyboard focus at the element center and removes listeners on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { result, unmount } = renderHook(() => useChartTooltip());
    const element = document.createElement("button");
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
      left: 10,
      top: 20,
      width: 40,
      height: 20,
    } as DOMRect);
    act(() =>
      result.current
        .bind("key", { title: "A", count: 1 })
        .onFocus({ currentTarget: element } as unknown as FocusEvent<Element>),
    );
    expect(result.current.tooltip).toMatchObject({ x: 30, y: 30 });
    unmount();
    expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
    remove.mockRestore();
  });
});
