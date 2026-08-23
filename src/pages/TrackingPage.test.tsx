import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TrackingPage } from "./TrackingPage";

describe("TrackingPage", () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("looks up an order with its reference and email and renders history", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      order: {
        reference: "KRA-123",
        status: "in_production",
        totalPaise: 89900,
        createdAt: "2026-08-23T10:00:00.000Z",
        items: [{ productName: "Ocean Gilded Coaster Set", quantity: 1, unitPricePaise: 89900 }],
        history: [{ status: "received", createdAt: "2026-08-23T10:00:00.000Z" }, { status: "in_production", note: "Making has started", createdAt: "2026-08-24T10:00:00.000Z" }],
      },
    }), { status: 200, headers: { "content-type": "application/json" } }));

    render(<TrackingPage />);
    fireEvent.change(screen.getByLabelText("Order reference"), { target: { value: "kra-123" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "param@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Track status" }));

    await waitFor(() => expect(screen.getByText("Making has started")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/orders/KRA-123?email=param%40example.com", expect.objectContaining({ headers: { accept: "application/json" } }));
    expect(screen.getByText("Ocean Gilded Coaster Set")).toBeInTheDocument();
  });

  it("uses the quote tracking endpoint when selected", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ quote: { reference: "QUOTE-123", status: "owner_review" } }), { status: 200 }));
    render(<TrackingPage />);
    fireEvent.click(screen.getByRole("radio", { name: "Quote request" }));
    fireEvent.change(screen.getByLabelText("Quote reference"), { target: { value: "QUOTE-123" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "owner@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Track status" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/quotes/QUOTE-123?email=owner%40example.com");
  });
});
