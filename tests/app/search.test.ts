import { afterEach, describe, expect, it, vi } from "vitest";
import { product } from "./fixtures";
import { searchProducts, catalogSearchWords } from "../../src/domain/search";
import { discoverProducts } from "../../src/domain/discovery";
import { normalizeStorefrontSettings } from "../../src/domain/storefront";
import { normalizeKhmer, segmentKhmer } from "../../src/modules/khmer-search";

const book = product({
  title: { en: "A guide for people", km: "មនុស្ស\u200bដែលមាន\u200bបាប" },
  author: "John Smith",
  sku: "GUIDE-01",
  barcodes: ["9780123456789"],
  categories: ["Theology"],
});
const ids = (books: (typeof book)[]) => books.map((p) => p.id);
afterEach(() => vi.restoreAllMocks());

describe("optional Khmer catalog search", () => {
  it("ignores invisible separators on either side without changing stored titles or Khmer marks", () => {
    for (const separator of ["\u200b", "\u200c", "\u200d", "\ufeff"]) {
      const p = product({ title: { km: `ព្រះ${separator}គម្ពីរ` } });
      expect(searchProducts([p], "ព្រះគម្ពីរ", true)).toEqual([p]);
      expect(
        searchProducts(
          [product({ title: { km: "ព្រះគម្ពីរ" } })],
          `ព្រះ${separator}គម្ពីរ`,
          true,
        ),
      ).toHaveLength(1);
      expect(p.title.km).toBe(`ព្រះ${separator}គម្ពីរ`);
    }
    expect(normalizeKhmer("ព្រះ\u200bគម្ពីរ")).toBe("ព្រះគម្ពីរ");
    expect(searchProducts([book], "មនុស្សដែលមានបាប", true)).toEqual([book]);
  });

  it("tries a phrase before fallback and requires every typed word across catalog fields", () => {
    const phrase = product({ id: "phrase", title: { km: "មនុស្សបាប" } });
    expect(ids(searchProducts([book, phrase], "មនុស្សបាប", true))).toEqual([
      "phrase",
    ]);
    for (const query of [
      "មនុស្ស បាប",
      "បាប មនុស្ស",
      "មនុស្ស\u200bបាប",
      "John បាប",
      "បាប GUIDE-01",
    ]) {
      expect(searchProducts([book], query, true)).toEqual([book]);
    }
    expect(searchProducts([book], "មនុស្ស ព្រះគម្ពីរ", true)).toEqual([]);
    expect(searchProducts([book], "មនុស្ស missing", true)).toEqual([]);
  });

  it("segments continuous Khmer only when needed and keeps SKU punctuation intact", () => {
    expect(segmentKhmer("មនុស្សបាប GUIDE-01")).toEqual([
      "មនុស្ស",
      "បាប",
      "guide-01",
    ]);
    expect(searchProducts([book], "មនុស្សបាប", true)).toEqual([book]);
    expect(searchProducts([book], "មនុស្សបាប GUIDE-01", true)).toEqual([book]);
  });

  it("works without Segmenter or Khmer ICU support, and never invokes ICU when disabled", () => {
    const ctor = vi.spyOn(Intl, "Segmenter").mockImplementation(function () {
      throw Error("unavailable");
    });
    expect(searchProducts([book], "មនុស្ស បាប", true)).toEqual([book]);
    expect(searchProducts([book], "មនុស្សបាប", true)).toEqual([]);
    ctor.mockClear();
    expect(searchProducts([book], "មនុស្សបាប", false)).toEqual([]);
    expect(ctor).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    vi.spyOn(Intl.Segmenter, "supportedLocalesOf").mockReturnValue([]);
    expect(segmentKhmer("មនុស្សបាប")).toEqual(["មនុស្សបាប"]);
    vi.restoreAllMocks();
    vi.spyOn(Intl, "Segmenter", "get").mockReturnValue(undefined as never);
    expect(searchProducts([book], "មនុស្ស បាប", true)).toEqual([book]);
    expect(searchProducts([book], "មនុស្សបាប", true)).toEqual([]);
  });

  it("retains ordinary title/author/SKU/barcode search and literal punctuation in either mode", () => {
    for (const enabled of [false, true]) {
      for (const query of [
        "PEOPLE",
        "john smith",
        "guide-01",
        "9780123456789",
      ]) {
        expect(searchProducts([book], query, enabled)).toEqual([book]);
      }
      for (const query of ["%", "_", "' OR 1=1", "missing"]) {
        expect(searchProducts([book], query, enabled)).toEqual([]);
      }
      expect(searchProducts([book], "  ", enabled)).toEqual([book]);
    }
    expect(searchProducts([book], "\u200b\u200d", true)).toEqual([]);
    expect(searchProducts([book], "មនុស្សដែលមានបាប", false)).toEqual([]);
    expect(normalizeStorefrontSettings().khmerSearchEnabled).toBe(true);
    expect(
      normalizeStorefrontSettings({ khmerSearchEnabled: false })
        .khmerSearchEnabled,
    ).toBe(false);
    expect(
      normalizeStorefrontSettings({ khmerSearchEnabled: "no" as never })
        .khmerSearchEnabled,
    ).toBe(true);
  });

  it("chooses fallback inside the selected category and preserves requested sorting before paging", () => {
    const outside = product({
      id: "outside",
      title: { km: "មនុស្សបាប" },
      categories: ["Family Life"],
    });
    const cheaper = { ...book, id: "cheap", price: 100 };
    for (const locale of ["en", "km"] as const) {
      expect(
        ids(
          discoverProducts([outside, book, cheaper], locale, {
            query: "មនុស្សបាប",
            category: "Theology",
            sort: "price",
            khmerSearchEnabled: true,
          }),
        ),
      ).toEqual(["cheap", "book"]);
      expect(
        discoverProducts([book], locale, {
          query: "មនុស្សបាប",
          khmerSearchEnabled: false,
        }),
      ).toEqual([]);
    }
  });
});

it("uses the serialized catalog vocabulary when browser ICU cannot segment Khmer", () => {
  const vocabulary = catalogSearchWords([book], true);
  expect(vocabulary).toEqual(expect.arrayContaining(["មនុស្ស", "បាប"]));
  expect(catalogSearchWords([book], false)).toBeUndefined();
  const ctor = vi.spyOn(Intl, "Segmenter").mockImplementation(function () {
    throw Error("no dictionary");
  });
  expect(searchProducts([book], "មនុស្សបាប", true, vocabulary)).toEqual([book]);
  expect(
    searchProducts([book], "មនុស្សបាប GUIDE-01", true, vocabulary),
  ).toEqual([book]);
  expect(
    searchProducts([book], "មនុស្សមិនស្គាល់បាប", true, vocabulary),
  ).toEqual([]);
  expect(ctor).not.toHaveBeenCalled();
  expect(searchProducts([book], "មនុស្សបាប", true, [])).toEqual([]);
});
