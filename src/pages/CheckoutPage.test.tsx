import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider } from "../features/cart";
import { CART_STORAGE_KEY } from "../features/cart/cartStorage";
import type { CartItem } from "../features/cart/types";
import { CheckoutPage } from "./CheckoutPage";

function renderCheckout(item: CartItem) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([item]));
  return render(
    <MemoryRouter>
      <CartProvider>
        <CheckoutPage />
      </CartProvider>
    </MemoryRouter>,
  );
}

function completeCustomerDetails() {
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Param Parekh" } });
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "9876543210" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "param@example.com" } });
}

describe("CheckoutPage", () => {
  afterEach(cleanup);

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("submits a price-on-request product as a plain quote line", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ reference: "QUOTE-123" }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    renderCheckout({
      id: "catalog-varmala",
      productId: "varmala",
      name: "Varmala Preservation Frame",
      quantity: 1,
      unitPricePaise: 0,
      pricingMode: "quote",
    });

    completeCustomerDetails();
    fireEvent.click(screen.getByRole("button", { name: "Request a quote" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [url, request] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/quotes");
    expect(JSON.parse(String(request?.body))).toMatchObject({
      customer: { name: "Param Parekh", email: "param@example.com", phone: "9876543210" },
      items: [{ productId: "varmala", quantity: 1 }],
    });
    expect(JSON.parse(String(request?.body)).items[0]).toEqual({ productId: "varmala", quantity: 1 });
  });

  it("allows prepaid pickup and submits the selected payment method", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ reference: "KRA-123" }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    renderCheckout({
      id: "catalog-bookmark",
      productId: "bookmark",
      name: "Pressed Flower Bookmark",
      quantity: 2,
      unitPricePaise: 29900,
      pricingMode: "fixed",
    });

    completeCustomerDetails();
    fireEvent.click(screen.getByRole("radio", { name: /Prepaid/ }));
    fireEvent.click(screen.getByRole("button", { name: "Place pickup order" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [, request] = fetchMock.mock.calls[0] ?? [];
    expect(JSON.parse(String(request?.body))).toMatchObject({
      items: [{ productId: "bookmark", quantity: 2 }],
      fulfillmentMethod: "vadodara_pickup",
      paymentMethod: "online_pending",
    });
  });
});
