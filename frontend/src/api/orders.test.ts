import { describe, expect, it } from "vitest";
import { normalizeOrder } from "./orders";

describe("normalizeOrder (BUG-051 / BUG-016 snapshots)", () => {
  it("extracts customer_name, customer_email, shipping_address_snapshot, and invoice_contact_snapshot", () => {
    const order = normalizeOrder({
      id: "ord-1",
      order_number: "UM-500001",
      user_id: "usr-42",
      customer_name: "Arya Khanal",
      customer_email: "arya.khanal@gmail.com",
      status: "confirmed",
      payment_method: "COD",
      delivery_fee: 150,
      subtotal_amount: 11499,
      total_amount: 11649,
      shipping_address_snapshot: {
        full_name: "Arya Khanal",
        phone_number: "9841000001",
        region_name: "Gandaki Province",
        city_name: "Pokhara",
        area_name: "Lakeside",
        address_line: "Street 14, Baidam",
      },
      invoice_contact_snapshot: {
        full_name: "Arya Khanal (Billing)",
        email: "billing.arya@gmail.com",
        phone_number: "9801112233",
      },
      items: [
        {
          id: "oi-1",
          product_id: "p-1",
          product_name: "Bluetooth Tower Speaker",
          unit_price: 11499,
          quantity: 1,
        },
      ],
    });

    expect(order.userId).toBe("usr-42");
    expect(order.userName).toBe("Arya Khanal");
    expect(order.userEmail).toBe("arya.khanal@gmail.com");
    expect(order.contactPhone).toBe("9841000001");
    expect(order.shipping).toBe(150);
    expect(order.shippingAddress).toBe(
      "Arya Khanal, Street 14, Baidam, Lakeside, Pokhara, Gandaki Province",
    );
    expect(order.invoiceContactSnapshot).toEqual({
      fullName: "Arya Khanal (Billing)",
      email: "billing.arya@gmail.com",
      phone: "9801112233",
    });
  });

  it("falls back to invoice_contact_snapshot name/email/phone when customer fields are absent", () => {
    const order = normalizeOrder({
      id: "ord-2",
      status: "pending",
      shipping_address_snapshot: JSON.stringify({
        formatted_address: "Mahendrapul, Pokhara, Gandaki Province",
      }),
      invoice_contact_snapshot: JSON.stringify({
        full_name: "Sita Gurung",
        email: "sita@example.com",
        phone: "9846000002",
      }),
      items: [],
    });

    expect(order.userName).toBe("Sita Gurung");
    expect(order.userEmail).toBe("sita@example.com");
    expect(order.contactPhone).toBe("9846000002");
    expect(order.shippingAddress).toBe("Mahendrapul, Pokhara, Gandaki Province");
  });
});
