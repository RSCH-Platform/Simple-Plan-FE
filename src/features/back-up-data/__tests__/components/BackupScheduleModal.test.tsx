import { createRef } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackupScheduleModal from "../../components/BackupScheduleModal";
const schedule = {
  enabled: true,
  frequency: "weekly" as const,
  time: "02:00",
  dayOfWeek: 1,
  dayOfMonth: 1,
};
let frames: FrameRequestCallback[];
beforeEach(() => {
  frames = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 100,
    y: 100,
    top: 100,
    right: 240,
    bottom: 140,
    left: 100,
    width: 140,
    height: 40,
    toJSON: () => ({}),
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(200);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function finishPositioning() {
  act(() => {
    frames.splice(0).forEach((frame) => frame(0));
  });
  expect(screen.getByRole("dialog", { name: "Pengaturan Back Up Otomatis" })).toBeVisible();
}
describe("backup schedule", () => {
  it("loads current settings and saves them", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue(undefined);
    const close = vi.fn();
    const anchor = createRef<HTMLDivElement>();
    render(
      <>
        <div ref={anchor} />
        <BackupScheduleModal
          show
          schedule={schedule}
          anchorRef={anchor}
          onClose={close}
          onSave={save}
        />
      </>,
    );
    finishPositioning();
    const button = await screen.findByRole("button", { name: "Simpan" });
    await user.click(button);
    await waitFor(() => expect(save).toHaveBeenCalledWith(schedule));
    expect(close).toHaveBeenCalledOnce();
  });
  it("shows save errors without closing", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockRejectedValue(new Error("Schedule failed"));
    const close = vi.fn();
    const anchor = createRef<HTMLDivElement>();
    render(
      <>
        <div ref={anchor} />
        <BackupScheduleModal
          show
          schedule={schedule}
          anchorRef={anchor}
          onClose={close}
          onSave={save}
        />
      </>,
    );
    finishPositioning();
    await user.click(await screen.findByRole("button", { name: "Simpan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Schedule failed");
    expect(close).not.toHaveBeenCalled();
  });
  it("requires a day when switching to a weekly schedule", async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    const anchor = createRef<HTMLDivElement>();
    render(
      <>
        <div ref={anchor} />
        <BackupScheduleModal
          show
          schedule={{ ...schedule, frequency: "daily" }}
          anchorRef={anchor}
          onClose={vi.fn()}
          onSave={save}
        />
      </>,
    );
    finishPositioning();
    await user.click(await screen.findByRole("button", { name: "Setiap Hari" }));
    await user.click(screen.getAllByRole("option", { name: "Setiap Minggu" })[0]);
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByText("Hari wajib diisi!")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });
});
