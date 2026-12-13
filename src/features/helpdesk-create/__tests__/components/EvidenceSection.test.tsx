import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import EvidenceSection from "../../components/EvidenceSection";

function Form() {
  const [file, setFile] = useState<File | null>(null);
  return <EvidenceSection value={file} onChange={setFile} />;
}
describe("EvidenceSection", () => {
  it("accepts and removes evidence", async () => {
    const user = userEvent.setup();
    const { container } = render(<Form />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File(["photo"], "damage.png", { type: "image/png" }));
    expect(screen.getByText("damage.png")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hapus file" }));
    expect(screen.getByRole("button", { name: "Pilih Dokumen" })).toBeInTheDocument();
  });
  it("rejects unsupported extensions and oversized files", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { container } = render(<Form />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, new File(["x"], "file.exe"));
    expect(screen.getByRole("alert")).toHaveTextContent("Format file tidak didukung");
    await user.upload(input, new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.pdf"));
    expect(screen.getByRole("alert")).toHaveTextContent("Ukuran file maksimal 5MB");
  });
});
