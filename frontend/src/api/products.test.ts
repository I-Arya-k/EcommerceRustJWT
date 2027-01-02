import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "./client";
import {
  fetchCategories,
  fetchProducts,
  normalizeProduct,
  resolveImageUrl,
  updateAdminProduct,
} from "./products";

describe("products API normalization", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves relative upload paths against API_BASE_URL", () => {
    expect(resolveImageUrl("/uploads/img-123.png")).toBe(`${API_BASE_URL}/uploads/img-123.png`);
    expect(resolveImageUrl("https://cdn.example.com/item.jpg")).toBe(
      "https://cdn.example.com/item.jpg",
    );
  });

  it("normalizes backend product fields safely", () => {
    const product = normalizeProduct({
      id: 10,
      name: "Wireless Headphones",
      description: "Noise-cancelling over-ear headphones",
      price: "129.99" as unknown as number,
      stock: 25,
      category: "Electronics",
      image_url: "/uploads/headphones.png",
      sku: "ELEC-001",
      is_active: true,
    });

    expect(product).toMatchObject({
      id: 10,
      name: "Wireless Headphones",
      description: "Noise-cancelling over-ear headphones",
      price: 129.99,
      stock: 25,
      category: "Electronics",
      image: `${API_BASE_URL}/uploads/headphones.png`,
      sku: "ELEC-001",
      isActive: true,
    });
  });

  it("fetches active products and categories from backend endpoints", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                id: 1,
                name: "Studio Lamp",
                description: "Warm desk lamp",
                price: 3299,
                stock: 12,
                category: "Home",
                image_url: "/uploads/lamp.jpg",
                sku: "HOME-001",
                is_active: true,
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: ["Electronics", "Home"] }), { status: 200 }),
      );

    const products = await fetchProducts();
    expect(products).toHaveLength(1);
    expect(products[0].image).toBe(`${API_BASE_URL}/uploads/lamp.jpg`);

    const categories = await fetchCategories();
    expect(categories).toEqual(["Electronics", "Home"]);

    fetchSpy.mockRestore();
  });

  it("sends explicit null in JSON and empty string in FormData when clearing custom tax settings", async () => {
    const jsonSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { id: "p-1", name: "TV", price: 45000, stock: 5, category: "TV & Audio" },
        }),
        { status: 200 },
      ),
    );

    await updateAdminProduct("p-1", {
      tax_enabled: true,
      tax_rate_id: null,
      tax_type: null,
      tax_percentage: null,
      price_includes_tax: null,
    });

    const jsonCallBody = JSON.parse(String(jsonSpy.mock.calls[0]?.[1]?.body));
    expect(jsonCallBody).toMatchObject({
      tax_enabled: true,
      tax_rate_id: null,
      tax_type: null,
      tax_percentage: null,
      price_includes_tax: null,
    });
    expect("tax_percentage" in jsonCallBody).toBe(true);
    jsonSpy.mockRestore();

    const fdSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { id: "p-1", name: "TV", price: 45000, stock: 5, category: "TV & Audio" },
        }),
        { status: 200 },
      ),
    );
    const file = new File(["img"], "tv.png", { type: "image/png" });
    await updateAdminProduct("p-1", {
      imageFile: file,
      tax_rate_id: null,
      tax_type: null,
      tax_percentage: null,
      price_includes_tax: null,
    });

    const fd = fdSpy.mock.calls[0]?.[1]?.body as FormData;
    expect(fd.get("tax_rate_id")).toBe("");
    expect(fd.get("tax_type")).toBe("");
    expect(fd.get("tax_percentage")).toBe("");
    expect(fd.get("price_includes_tax")).toBe("");
    fdSpy.mockRestore();
  });
});
