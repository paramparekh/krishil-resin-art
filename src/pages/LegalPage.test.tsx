import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LegalPage } from "./LegalPage";

describe("LegalPage", () => {
  it("does not present unapproved policy copy as final", () => {
    render(<MemoryRouter><LegalPage kind="refunds" /></MemoryRouter>);
    expect(screen.getByText(/not approved policy/i)).toBeInTheDocument();
    expect(screen.getByText(/No policy terms are being represented/i)).toBeInTheDocument();
  });
});
