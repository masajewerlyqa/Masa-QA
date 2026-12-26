import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, insert } = vi.hoisted(() => {
  const insert = vi.fn(() => ({
    select: () => ({ single: async () => ({ data: { id: "product-1" }, error: null }) }),
  }));
  const count = { select: () => ({ eq: () => ({ is: async () => ({ count: 0, error: null }) }) }), insert };
  return { from: vi.fn(() => count), insert };
});

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from }) }));
vi.mock("@/lib/auth", () => ({
  getCurrentUserWithProfileOrActing: async () => ({ user: { id: "seller-1" }, profile: { role: "seller" } }),
}));
vi.mock("@/lib/seller", () => ({
  getSellerStore: async () => ({ id: "store-1", seller_plan: "basic" }),
  getSellerProductById: vi.fn(),
}));

import { createProduct } from "./actions";

const platinum = {
  title: "Ring",
  category: "Ring" as const,
  metal_type: "Platinum",
  weight: 5,
  stock_quantity: 1,
};

describe("createProduct without a calculated price", () => {
  beforeEach(() => insert.mockClear());

  it("is refused when the product would go on sale", async () => {
    const result = await createProduct({ ...platinum, status: "active" });
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("can still be saved as a draft", async () => {
    const result = await createProduct({ ...platinum, status: "draft" });
    expect(result.ok).toBe(true);
    expect(insert).toHaveBeenCalledOnce();
  });
});
