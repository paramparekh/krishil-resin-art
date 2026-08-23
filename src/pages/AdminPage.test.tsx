import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminPage } from "./AdminPage";

describe("AdminPage", () => {
  it("shows ordinary orders and quote inquiries without design review controls", () => {
    render(<AdminPage />);

    expect(screen.getByText("Quote inquiry")).toBeInTheDocument();
    expect(screen.getAllByText("Customer order")).not.toHaveLength(0);
    expect(screen.queryByText("Custom design")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /approve/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark customer contacted" }));
    expect(screen.getByText("Customer contacted")).toBeInTheDocument();
  });
});
