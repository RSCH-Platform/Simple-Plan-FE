import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import DownloadOptions from "../../components/DownloadOptions";

describe("report download options", () => {
  it.each([
    ["PDF", "pdf"],
    ["Excel", "excel"],
  ])("validates selection and sends %s format", async (label, format) => {
    const user = userEvent.setup();
    const download = vi.fn();
    render(<DownloadOptions hasData onDownload={download} />);
    await user.click(screen.getByRole("button", { name: "Unduh" }));
    const panel = screen.getByText("Unduh Laporan").parentElement!.parentElement!;
    await user.click(within(panel).getByRole("button", { name: "Unduh" }));
    expect(screen.getByText("Format laporan harus dipilih!")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: label }));
    await user.click(within(panel).getByRole("button", { name: "Unduh" }));
    expect(download).toHaveBeenCalledWith(format);
    expect(screen.queryByText("Unduh Laporan")).not.toBeInTheDocument();
  });
  it("shows the empty state and closes without downloading", async () => {
    const user = userEvent.setup();
    const download = vi.fn();
    render(<DownloadOptions hasData={false} onDownload={download} />);
    await user.click(screen.getByRole("button", { name: "Unduh" }));
    expect(screen.getByText("Tidak ada data yang dapat diunduh.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tutup pop-up" }));
    expect(download).not.toHaveBeenCalled();
  });
});
