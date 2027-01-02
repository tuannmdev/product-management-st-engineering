import { parseProductFilters } from "../use-product-filters";

const parse = (query: string) => parseProductFilters(new URLSearchParams(query));

describe("parseProductFilters", () => {
  it("falls back to defaults for invalid values", () => {
    expect(parse("page=0&pageSize=7&sort=random&status=Unknown")).toEqual({
      page: 1,
      pageSize: 20,
      sort: "-createdAt",
    });
  });

  it("drops a max price that is lower than the min price", () => {
    expect(parse("minPrice=500&maxPrice=100")).toMatchObject({
      minPrice: 500,
      maxPrice: undefined,
    });
  });

  it("reads attribute filters only when a category is selected", () => {
    expect(parse("attributes[color]=Navy").attributes).toBeUndefined();
    expect(
      parse("categoryId=c1&attributes[color]=Navy&attributes[size]=%20M%20").attributes,
    ).toEqual({ color: "Navy", size: "M" });
  });

  it("ignores blank or malformed attribute keys and caps the count", () => {
    const codes = Array.from({ length: 12 }, (_, index) => `attributes[a${index}]=x`).join("&");
    const attributes = parse(`categoryId=c1&attributes[]=x&attributes[blank]=&${codes}`).attributes;

    expect(attributes).not.toHaveProperty("blank");
    expect(Object.keys(attributes ?? {})).toHaveLength(10);
  });
});
