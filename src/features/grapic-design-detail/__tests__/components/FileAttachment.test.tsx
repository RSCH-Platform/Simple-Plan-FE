import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import FileAttachment from "../../components/FileAttachment";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe("design attachment", () => {
  it("shows a preview link and disables download when the URL is absent", () => {
    const { rerender } = render(
      <FileAttachment file={{ name: "fiction.pdf", size: "1 KB", url: "/fiction.pdf" }} />,
    );
    expect(screen.getByRole("link", { name: "Preview fiction.pdf" })).toHaveAttribute(
      "href",
      "/fiction.pdf",
    );
    rerender(<FileAttachment file={{ name: "fiction.pdf", size: "1 KB", url: "" }} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download fiction.pdf" })).toBeDisabled();
  });
  it("reports a failed download without creating a browser download", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<FileAttachment file={{ name: "fiction.pdf", size: "1 KB", url: "/fiction.pdf" }} />);
    await user.click(screen.getByRole("button", { name: "Download fiction.pdf" }));
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith("/fiction.pdf");
  });
});
