import PDFDocument from "pdfkit";
import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { originalReceiptIdentity } from "../../src/domain/receipts";
import type {
  ResellerDelivery,
  ResellerDetail,
} from "../../src/domain/resellers";
import {
  consignmentDeliveryNotePdf,
  resellerAccountStatementPdf,
} from "../../src/server/reseller-pdf";

const store = {
  ...originalReceiptIdentity,
  legalName: "Synthetic Gathered Type Publisher",
  address: "100 Test Road",
  phone: "000000000",
  note: "private-test-note",
};
const snapshot = {
  id: "test-delivery",
  resellerId: "synthetic-reseller",
  reference: "CDN-000042",
  effectiveOn: "2023-09-30",
  recordedAt: "2023-09-30T00:00:00Z",
  voidedAt: null,
};
const delivery: ResellerDelivery = {
  ...snapshot,
  kind: "delivery",
  deliveryKind: "delivery",
  actor: "private-staff-id",
  notes: "private-delivery-note",
  state: "acknowledged",
  contentsDigest: "private-delivery-digest",
  acknowledgement: {
    method: "drawn",
    signerName: "Synthetic Receiver",
    signerRole: "Store clerk",
    acknowledgedAt: "2023-09-30T00:00:00Z",
    acknowledgedBy: "private-staff-id",
    waiverReason: "private-waiver-reason",
  },
  recipient: {
    nameEn: "Synthetic Books",
    nameKm: "ហាងសៀវភៅ",
    contactPerson: "Synthetic Contact",
    phone: "012345678",
    address: "1 Test Road",
  },
  retailTotal: 250,
  taxEstimate: {
    currency: "USD",
    policy: { mode: "added", rateBps: 1000, version: "test" },
    netTotal: 176,
    beforeTax: 176,
    tax: 18,
    total: 194,
  },
  lines: [
    {
      id: "line-1",
      productId: "book",
      quantity: 2,
      remaining: 2,
      sku: "SYNTH-BOOK",
      title: { en: "Synthetic Reader", km: "សៀវភៅអាន" },
      barcodes: ["9789924566021"],
      components: [],
      retailUnit: 125,
      netUnit: 88,
      discountBps: 3000,
    },
  ],
};
const account: ResellerDetail = {
  reseller: {
    id: "synthetic-reseller",
    nameEn: "Synthetic Books",
    nameKm: "ហាងសៀវភៅ",
    archived: false,
  },
  holdings: [
    {
      productId: "book",
      sku: "SYNTH-BOOK",
      title: delivery.lines[0].title,
      delivered: 5,
      returned: 0,
      sold: 2,
      charged: 0,
      writtenOff: 0,
      held: 3,
      retailValue: 375,
      netValue: 264,
    },
  ],
  account: {
    currency: "USD",
    balance: 88,
    entries: [
      {
        ...snapshot,
        reference: "CSR-000002",
        kind: "report",
        amount: 176,
        change: 176,
        runningBalance: 176,
        reportPayment: null,
      },
      {
        ...snapshot,
        reference: "CPY-000003",
        kind: "payment",
        amount: 88,
        change: -88,
        runningBalance: 88,
        reportPayment: null,
      },
    ],
  },
  timeline: [
    {
      ...snapshot,
      kind: "payment",
      amount: 88,
      method: "bank-deposit",
      reportId: null,
      bankReference: "private-bank-reference",
      payer: "private-payer",
      notes: "private-payment-note",
    },
  ],
};
afterEach(() => vi.restoreAllMocks());
function textDrawn() {
  const spy = vi.spyOn(PDFDocument.prototype, "text");
  return () => spy.mock.calls.map(([value]) => value).join("\n");
}

it("renders the bilingual delivery note with snapshotted terms, tax estimate and drawn signature", async () => {
  const text = textDrawn();
  const signature = await sharp({
    create: { width: 30, height: 15, channels: 3, background: "#193557" },
  })
    .png()
    .toBuffer();
  const pdf = await consignmentDeliveryNotePdf(delivery, store, signature);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.subarray(-6).toString()).toBe("%%EOF\n");
  expect(
    pdf.toString("latin1").match(/\/Subtype \/Image/g)?.length,
  ).toBeGreaterThan(1);
  expect(pdf.toString("latin1")).toContain("/FontFile2");
  for (const value of [
    "Consignment delivery note",
    "ប័ណ្ណប្រគល់សៀវភៅផ្ញើលក់",
    "Synthetic Gathered Type Publisher",
    "CDN-000042",
    "2023-09-30",
    "Synthetic Contact",
    "9789924566021",
    "សៀវភៅអាន",
    "$1.25",
    "30%",
    "$0.88",
    "$1.76",
    "$2.50",
    "$0.74",
    "$0.18",
    "Copies\n2",
    "Added tax estimate",
    "Total if all copies sell\n$1.94",
    "Books remain Gathered Type's property until sold",
    "Delivered by",
    "Received by",
    "Synthetic Receiver",
    "Store clerk",
    "Drawn signature",
    "Phnom Penh",
  ])
    expect(text()).toContain(value);
  for (const value of [
    "Tax receipt",
    "private-staff-id",
    "private-delivery-note",
    "private-waiver-reason",
    "private-delivery-digest",
    "private-test-note",
  ])
    expect(text()).not.toContain(value);
});

it("repeats headers while paginating long Khmer delivery notes and handles unsigned notes", async () => {
  const draw = vi.spyOn(PDFDocument.prototype, "text");
  const text = () => draw.mock.calls.map(([value]) => value).join("\n");
  const pdf = await consignmentDeliveryNotePdf(
    {
      ...delivery,
      state: "awaiting-signature",
      acknowledgement: null,
      lines: Array.from({ length: 60 }, (_, i) => ({
        ...delivery.lines[0],
        sku: `SYNTH-BOOK-${i + 1}`,
        title: {
          en: "A long synthetic reader title with multiple ordinary words",
          km: "សៀវភៅអានសម្រាប់អ្នកចាប់ផ្ដើមរៀនភាសាខ្មែរ",
        },
      })),
    },
    store,
  );
  expect(
    pdf.toString("latin1").match(/\/Type \/Page\b/g)!.length,
  ).toBeGreaterThan(1);
  expect(text().match(/Code \/ ISBN/g)!.length).toBeGreaterThan(1);
  expect(text()).toContain("SYNTH-BOOK-60");
  for (const [value, x, y] of draw.mock.calls) {
    if (typeof value === "string" && /^Page \d+$/.test(value)) {
      expect(x).toBeGreaterThan(350);
      expect(y).toBe(797);
    }
    if (value === "Consignment delivery note") expect([43, 797]).toContain(y);
  }
  expect(text()).toContain("Received by");
  expect(text()).not.toContain("Synthetic Receiver");
});

it("keeps every delivery total together at a page boundary", async () => {
  const text = textDrawn();
  const copies = 24;
  await consignmentDeliveryNotePdf(
    {
      ...delivery,
      lines: Array.from({ length: copies }, (_, i) => ({
        ...delivery.lines[0],
        quantity: 1,
        sku: `SYNTH-BOOK-${i + 1}`,
        title: {
          en: `Consignment Book Rehearsal ${i + 1} 1234567`,
          km: "សៀវភៅផ្ញើលក់",
        },
      })),
      retailTotal: 3000,
      taxEstimate: {
        ...delivery.taxEstimate,
        netTotal: 2112,
        beforeTax: 2112,
        tax: 211,
        total: 2323,
      },
    },
    store,
  );
  const pages = text().split(/\nPage \d+\b/);
  const summary = pages.find((page) => page.includes("Retail value"))!;
  expect(summary).toContain("Copies\n24");
  expect(summary).toContain("Retail value\n$30.00");
  expect(summary).toContain("Consignment discount\n$8.88");
  expect(summary).toContain("Net if all copies sell\n$21.12");
  expect(summary).toContain("Added tax estimate if all copies sell\n$2.11");
  expect(summary).toContain("Total if all copies sell\n$23.23");
});

it("renders statement holdings, running balance and credit without bank or internal evidence", async () => {
  const text = textDrawn();
  const pdf = await resellerAccountStatementPdf(account, store);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  for (const value of [
    "Statement of account",
    "Consignment holdings",
    "SYNTH-BOOK",
    "$3.75",
    "$2.64",
    "CSR-000002",
    "CPY-000003",
    "Running balance",
    "-$0.88",
    "Balance due (USD)\n$0.88",
  ])
    expect(text()).toContain(value);
  for (const value of [
    "private-bank-reference",
    "private-payer",
    "private-payment-note",
  ])
    expect(text()).not.toContain(value);
  await resellerAccountStatementPdf(
    { ...account, account: { ...account.account, balance: -15 } },
    store,
  );
  expect(text()).toContain("Balance due (USD)\n$0.00");
  expect(text()).toContain("Credit carried forward (USD)\n$0.15");
});
