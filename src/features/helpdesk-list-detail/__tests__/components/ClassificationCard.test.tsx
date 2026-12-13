import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ClassificationCard from "../../components/detail/ClassificationCard";
const props = {
  isClassifying: true,
  isClassificationSaved: false,
  isSarpras: false,
  classificationRef: null,
  kategoriSarpras: "",
  setKategoriSarpras: vi.fn(),
  kategoriSarprasOptions: [],
  kategoriSarprasError: "",
  setKategoriSarprasError: vi.fn(),
  kategoriMutu: "",
  setKategoriMutu: vi.fn(),
  kategoriMutuOptions: [{ label: "Safety", value: "1" }],
  kategoriMutuError: "",
  setKategoriMutuError: vi.fn(),
  tagsIT: "2",
  setTagsIT: vi.fn(),
  tagsITOptions: [{ label: "Lain-lain", value: "2" }],
  tagsITError: "",
  setTagsITError: vi.fn(),
  customITTag: "",
  setCustomITTag: vi.fn(),
  customITTagError: "",
  setCustomITTagError: vi.fn(),
};
describe("ClassificationCard", () => {
  it("shows and updates custom tags for the other option", async () => {
    const user = userEvent.setup();
    const update = vi.fn();
    render(<ClassificationCard {...props} setCustomITTag={update} />);
    await user.type(screen.getByPlaceholderText("Masukkan tags IT"), "Printer");
    expect(update).toHaveBeenCalled();
  });
  it("displays the saved custom tag and category", () => {
    render(
      <ClassificationCard
        {...props}
        isClassifying={false}
        isClassificationSaved
        classificationDetail={{
          tik_detail: {
            quality_category: { id: 1, name: "Safety" },
            it_tag: { id: 2, name: "Lain-lain" },
            custom_it_tag_text: " Printer ",
          },
        }}
      />,
    );
    expect(screen.getByText("Safety")).toBeInTheDocument();
    expect(screen.getByText("Printer")).toBeInTheDocument();
  });
});
