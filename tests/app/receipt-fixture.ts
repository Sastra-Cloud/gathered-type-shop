import type { Order } from "../../src/domain/types";
import { originalReceiptIdentity } from "../../src/domain/receipts";
import { quoteCart } from "../../src/domain/quote";
import { cashSettlement } from "../../src/domain/money";
import { product } from "./fixtures";

export function receiptOrder(count = 1, locale: "en" | "km" = "en"): Order {
  const products = Array.from({ length: count }, (_, i) =>
    product({
      id: `receipt-${i}`,
      sku: `BOOK-${i + 1}`,
      price: 350,
      posTaxBps: 1000,
      title: {
        en: `A helpful book ${i + 1}`,
        km: `សៀវភៅសម្រាប់ការអាន ${i + 1}`,
      },
    }),
  );
  const quote = quoteCart(
    products,
    products.map((p) => ({ productId: p.id, quantity: 2 })),
    locale,
    "delivery",
    "web",
    { code: "WELCOME", type: "percent", amount: 1000, minimum: 0 },
  );
  return {
    id: "c2232edf-426b-4477-a91c-ded90e15eb45",
    reference: "PP-TEST-RECEIPT",
    receipt: {
      ...originalReceiptIdentity,
      displayName: "Sample Bookshop",
      legalName: "Sample Legal Business Ltd.",
      address: "123 Sample Street\nPhnom Penh, Cambodia",
      phone: "012 345 678",
      email: "shop@example.test",
      website: "example.test",
      registration: "SAMPLE-TAX-123",
    },
    channel: "pos",
    locale,
    customer: {
      name: "Sample Customer / អតិថិជន",
      email: "buyer@example.test",
      organization: "Sample organization",
      phone: "012 000 000",
      address: "456 Test Road",
      city: "Phnom Penh",
      notes: "PRIVATE INTERNAL CUSTOMER NOTES MUST NOT APPEAR",
    },
    quote,
    payment: "confirmed",
    fulfillment: "collected",
    method: "cash",
    state: "placed",
    cash: cashSettlement(
      quote.total,
      [{ currency: "USD", amount: quote.total + 100 }],
      4100,
      "KHR",
    ),
    created_at: "2026-10-30T04:15:00.000Z",
    exception: null,
    refunded: 0,
    returned: {},
  };
}
