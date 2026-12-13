import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BarcodeScanner from "../../components/BarcodeScanner";

const camera = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  clear: vi.fn(),
  flash: vi.fn(),
  scan: vi.fn(),
  detected: undefined as undefined | ((value: string) => void),
}));
vi.mock("html5-qrcode", () => ({
  Html5QrcodeSupportedFormats: { QR_CODE: 0, CODE_128: 1, CODE_39: 2, EAN_13: 3, EAN_8: 4 },
  Html5Qrcode: class {
    isScanning = false;
    async start(_a: unknown, _b: unknown, callback: (text: string) => void) {
      camera.detected = callback;
      await camera.start();
      this.isScanning = true;
    }
    async stop() {
      await camera.stop();
      this.isScanning = false;
    }
    clear() {
      camera.clear();
    }
    applyVideoConstraints(value: unknown) {
      return camera.flash(value);
    }
    scanFile(file: File, verbose: boolean) {
      return camera.scan(file, verbose);
    }
  },
}));
beforeEach(() => {
  vi.clearAllMocks();
  camera.detected = undefined;
  camera.start.mockResolvedValue(undefined);
  camera.stop.mockResolvedValue(undefined);
  camera.flash.mockResolvedValue(undefined);
});
describe("BarcodeScanner", () => {
  it("starts the camera, trims and emits only the first nonempty scan, then cleans up", async () => {
    const success = vi.fn();
    const { unmount } = render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={success} />);
    await waitFor(() => expect(camera.start).toHaveBeenCalledOnce());
    await act(async () => {
      camera.detected?.("  ");
      camera.detected?.(" UID-1 ");
      camera.detected?.("UID-2");
    });
    expect(success).toHaveBeenCalledOnce();
    expect(success).toHaveBeenCalledWith("UID-1");
    unmount();
    await waitFor(() => expect(camera.stop).toHaveBeenCalledOnce());
    expect(camera.clear).toHaveBeenCalledOnce();
  });
  it("shows camera errors and leaves the gallery available", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    camera.start.mockRejectedValue(new Error("permission"));
    render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={vi.fn()} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Kamera tidak dapat dibuka");
    expect(screen.getByRole("button", { name: "Flash kamera" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pilih gambar dari galeri" })).toBeEnabled();
    log.mockRestore();
  });
  it("toggles the torch and reports unsupported flash", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={vi.fn()} />);
    const flash = screen.getByRole("button", { name: "Flash kamera" });
    await waitFor(() => expect(flash).toBeEnabled());
    await user.click(flash);
    expect(flash).toHaveAttribute("aria-pressed", "true");
    camera.flash.mockRejectedValueOnce(new Error("unsupported"));
    await user.click(flash);
    expect(await screen.findByRole("alert")).toHaveTextContent("Flash tidak didukung");
    log.mockRestore();
  });
  it("reads an uploaded image after stopping the camera", async () => {
    const user = userEvent.setup();
    const success = vi.fn();
    camera.scan.mockResolvedValue(" UID-9 ");
    const { container } = render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={success} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Pilih gambar dari galeri" })).toBeEnabled(),
    );
    const file = new File(["image"], "qr.png", { type: "image/png" });
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, file);
    await waitFor(() => expect(success).toHaveBeenCalledWith("UID-9"));
    expect(camera.stop).toHaveBeenCalled();
    expect(camera.scan).toHaveBeenCalledWith(file, false);
  });
  it("reports an unreadable image and restarts the camera", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    camera.scan.mockRejectedValue(new Error("unreadable"));
    const { container } = render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={vi.fn()} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Pilih gambar dari galeri" })).toBeEnabled(),
    );
    await user.upload(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      new File(["image"], "qr.png", { type: "image/png" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Kode tidak terbaca dari foto");
    await waitFor(() => expect(camera.start).toHaveBeenCalledTimes(2));
    log.mockRestore();
  });
  it("reports a failed camera restart after an unreadable image", async () => {
    const user = userEvent.setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    camera.start.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("restart"));
    camera.scan.mockRejectedValue(new Error("unreadable"));
    const { container } = render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={vi.fn()} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Pilih gambar dari galeri" })).toBeEnabled(),
    );
    await user.upload(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      new File(["image"], "qr.png", { type: "image/png" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Gagal membuka kembali kamera"),
    );
    log.mockRestore();
  });
  it("reports when the camera is not ready to capture", async () => {
    const user = userEvent.setup();
    render(<BarcodeScanner onBack={vi.fn()} onScanSuccess={vi.fn()} />);
    const capture = screen.getByRole("button", { name: "Ambil foto barcode" });
    await waitFor(() => expect(capture).toBeEnabled());
    await user.click(capture);
    expect(screen.getByRole("alert")).toHaveTextContent("Kamera belum siap");
  });
});
