import { describe, expect, it } from "vitest";
import { productFormSchema } from "./product";

const product = { title: "Ring", category: "Ring", gold_karat: "18K", stock_quantity: 1, status: "active" };

describe("productFormSchema weight", () => {
  it.each(["Gold", "ذهب", "silver", "فضة", "Diamond", "ألماس"])("is required for %s", (metal_type) => {
    expect(productFormSchema.safeParse({ ...product, metal_type }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...product, metal_type, weight: 4.5 }).success).toBe(true);
  });

  it("is optional for metals without a live price", () => {
    expect(productFormSchema.safeParse({ ...product, metal_type: "Platinum" }).success).toBe(true);
  });
});
