import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import DraftDesignCard from "../../components/DraftDesignCard";

describe("draft history", () => {
  it("shows the latest draft and expands and collapses earlier revisions", async () => {
    const user = userEvent.setup();
    render(
      <DraftDesignCard
        draft={{ date: "5 Mar 2026", notes: "Current", file: null }}
        revisionNote="Adjust color"
        history={[
          {
            id: "1",
            number: 1,
            date: "1 Mar 2026",
            notes: "First",
            file: null,
            revisionNote: "Update layout",
          },
        ]}
      />,
    );
    expect(screen.getByText("Draft 2")).toBeInTheDocument();
    expect(screen.getByText("Adjust color")).toBeInTheDocument();
    expect(screen.queryByText("First")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tampilkan lebih banyak" }));
    expect(screen.getByText("First")).toBeInTheDocument();
    expect(screen.getByText("Update layout")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show less" }));
    expect(screen.queryByText("First")).not.toBeInTheDocument();
  });
});
