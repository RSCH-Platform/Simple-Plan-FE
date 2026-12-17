import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import NotificationItem from "../../components/NotificationItem";
const notification = {
  id: "n1",
  title: "Repair complete",
  message: "Pump repaired",
  createdAt: "1 Jan 2026",
  createdAtRaw: "2026-01-01T00:00:00Z",
  category: "sistem" as const,
  isRead: false,
  url: "/maintenance/7",
};
describe("NotificationItem", () => {
  it("opens an unread notification and requests marking it read", async () => {
    const user = userEvent.setup();
    const read = vi.fn();
    const toggle = vi.fn();
    render(
      <MemoryRouter>
        <NotificationItem
          notification={notification}
          onRead={read}
          expanded={false}
          onToggleExpanded={toggle}
        />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: /Repair complete/ }));
    expect(toggle).toHaveBeenCalledWith("n1", true);
    expect(read).toHaveBeenCalledWith("n1");
  });
  it("shows details and an internal link without marking an already read item", async () => {
    const user = userEvent.setup();
    const read = vi.fn();
    const toggle = vi.fn();
    render(
      <MemoryRouter>
        <NotificationItem
          notification={{ ...notification, isRead: true }}
          onRead={read}
          expanded
          onToggleExpanded={toggle}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText("Pump repaired")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka halaman terkait" })).toHaveAttribute(
      "href",
      "/maintenance/7",
    );
    await user.click(screen.getByRole("button", { name: /Repair complete/ }));
    expect(toggle).toHaveBeenCalledWith("n1", false);
    expect(read).not.toHaveBeenCalled();
  });
});
