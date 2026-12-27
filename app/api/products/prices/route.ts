import { NextResponse } from "next/server";
import { z } from "zod";
import { getLiveProductPrices } from "@/lib/data/public";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(100) });

/**
 * Current prices for the mobile app, which reads products straight from the
 * database and would otherwise show the price stored when they were last saved.
 * Same calculation as the website and checkout. Row level security decides
 * which products the caller can see.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  }
  const prices = await getLiveProductPrices(parsed.data.ids);
  if (!prices) {
    return NextResponse.json({ ok: false, error: "Could not load prices" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, prices });
}
