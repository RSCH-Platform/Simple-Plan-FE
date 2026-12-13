import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ReporterSection from "../../components/ReporterSection";
const props = {
  reporterName: "Ayu",
  unit: "Ward",
  category: "tik" as const,
  selectedReporterId: "1",
  searchedUsers: [],
  isSearchingUsers: false,
  showUserResults: false,
  onReporterSearchChange: vi.fn(),
  onSelectReporter: vi.fn(),
  onCategoryChange: vi.fn(),
};
describe("ReporterSection", () => {
  it("renders a read-only reporter for ordinary users and changes category", async () => {
    const user = userEvent.setup();
    const category = vi.fn();
    render(<ReporterSection {...props} isSuperAdmin={false} onCategoryChange={category} />);
    expect(screen.getByDisplayValue("Ayu")).toHaveAttribute("readonly");
    expect(screen.getByDisplayValue("Ward")).toHaveAttribute("readonly");
    await user.click(screen.getByText("Sarana & Prasarana (Sarpras)"));
    expect(category).toHaveBeenCalledWith("sarpras");
  });
  it("shows reporter search feedback for administrators", () => {
    render(
      <ReporterSection
        {...props}
        isSuperAdmin
        isSearchingUsers
        searchUsersError="Search unavailable"
      />,
    );
    expect(screen.getByText("Mencari user...")).toBeInTheDocument();
    expect(screen.getByText("Search unavailable")).toBeInTheDocument();
  });
  it("allows administrators to search for and select a reporter", async () => {
    const user = userEvent.setup();
    const search = vi.fn();
    const select = vi.fn();
    const reporter = { id: 7, name: "Budi Santoso", unit: { id: 2, unit_name: "Ward" } };
    render(
      <ReporterSection
        {...props}
        isSuperAdmin
        selectedReporterId=""
        reporterName=""
        searchedUsers={[reporter]}
        onReporterSearchChange={search}
        onSelectReporter={select}
      />,
    );
    await user.click(screen.getByRole("button", { name: "" }));
    await user.type(screen.getAllByPlaceholderText("Cari nama pelapor...")[0], "Budi");
    expect(search).toHaveBeenCalled();
    await user.click((await screen.findAllByText("Budi Santoso"))[0]);
    expect(select).toHaveBeenCalledWith(reporter);
  });
});
