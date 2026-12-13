import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PriorityCard from "../../components/detail/PriorityCard";
const config = {
  critical: { limit: "1h", dot: "red", description: "Immediate" },
  high: { limit: "2h", dot: "red", description: "Urgent" },
  medium: { limit: "4h", dot: "blue", description: "Normal" },
  low: { limit: "8h", dot: "blue", description: "Routine" },
};
const options = [
  { value: "high" as const, label: "High", sla: "2h" },
  { value: "low" as const, label: "Low", sla: "8h" },
];
describe("PriorityCard", () => {
  it("calls the selection callback in assignment mode", async () => {
    const user = userEvent.setup();
    const setPriority = vi.fn();
    render(
      <PriorityCard
        isAssignmentMode
        isAssignmentSaved={false}
        priority={null}
        setPriority={setPriority}
        priorityOptions={options}
        savedPriority={null}
        priorityConfig={config}
      />,
    );
    await user.click(screen.getByRole("radio", { name: /High/ }));
    expect(setPriority).toHaveBeenCalledWith("high");
  });
  it("displays the saved priority and SLA", () => {
    render(
      <PriorityCard
        isAssignmentMode={false}
        isAssignmentSaved
        priority={null}
        setPriority={vi.fn()}
        priorityOptions={options}
        savedPriority="low"
        priorityConfig={config}
      />,
    );
    expect(screen.getByText("Low")).toBeInTheDocument();
    expect(screen.getByText("Routine")).toBeInTheDocument();
    expect(screen.getByText("8h")).toBeInTheDocument();
  });
});
