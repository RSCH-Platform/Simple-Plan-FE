import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TicketCategoryBadge } from "../../components/TicketCategoryBadge";
import { TicketPriorityBadge } from "../../components/TicketPriorityBadge";
import { TicketStatusBadge } from "../../components/TicketStatusBadge";
describe("ticket badges", () => {
  it.each(["Low", "Medium", "High", "Critical"] as const)("shows the %s priority", (priority) => {
    render(<TicketPriorityBadge priority={priority} />);
    expect(screen.getByText(priority)).toBeInTheDocument();
  });
  it("shows a dash when no priority is assigned", () => {
    render(<TicketPriorityBadge priority={null} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });
  it.each([
    "Baru",
    "Diklasifikasi",
    "Ditugaskan",
    "Ditolak",
    "Diproses",
    "Eskalasi",
    "Terselesaikan",
    "Ditutup",
  ] as const)("shows the %s status", (status) => {
    render(<TicketStatusBadge status={status} />);
    expect(screen.getByText(status)).toBeInTheDocument();
  });
  it.each(["TIK", "Sarpras"])("shows the %s category", (category) => {
    render(<TicketCategoryBadge category={category} />);
    expect(screen.getByText(category)).toBeInTheDocument();
  });
});
