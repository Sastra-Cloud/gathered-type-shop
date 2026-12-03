import type { Product } from "../../src/domain/types";
export function product(overrides: Partial<Product> = {}): Product {
  return {
    id: "book",
    sku: "BOOK-1",
    title: { en: "A book", km: "សៀវភៅ" },
    slug: { en: "a-book", km: "a-book" },
    description: { en: "A real test book" },
    author: "",
    categories: [],
    images: [],
    visible: ["en", "km"],
    active: true,
    price: 350,
    posPrice: null,
    choices: [],
    posChoices: [],
    taxBps: 1000,
    posTaxBps: 0,
    weightGrams: 500,
    managed: true,
    backorder: false,
    components: [],
    barcodes: ["BOOK-1"],
    version: 1,
    ...overrides,
  };
}
