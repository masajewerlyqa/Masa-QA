"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUserWithProfile } from "@/lib/auth";
import { requireServiceClient } from "@/lib/supabase/service";

export type ReportTargetType = "review" | "product" | "store";
export type ReportDecision = "remove" | "dismiss";
export type ReportActionResult = { ok: boolean; error?: string };

const REMOVAL: Record<ReportTargetType, { table: string; status: string }> = {
  review: { table: "reviews", status: "rejected" },
  product: { table: "products", status: "archived" },
  store: { table: "stores", status: "suspended" },
};

export async function resolveContentReport(
  targetType: ReportTargetType,
  targetId: string,
  decision: ReportDecision
): Promise<ReportActionResult> {
  const { user, profile } = await getCurrentUserWithProfile();
  if (!user || profile?.role !== "admin") return { ok: false, error: "Unauthorized" };
  if (!Object.hasOwn(REMOVAL, targetType)) return { ok: false, error: "Unknown target" };
  if (decision !== "remove" && decision !== "dismiss") return { ok: false, error: "Unknown decision" };

  const service = requireServiceClient();

  if (decision === "remove") {
    const { table, status } = REMOVAL[targetType];
    const { error } = await service.from(table).update({ status }).eq("id", targetId);
    if (error) return { ok: false, error: error.message };
  }

  const { error } = await service
    .from("content_reports")
    .update({
      status: decision === "remove" ? "actioned" : "dismissed",
      resolved_by: user.id,
      resolved_at: new Date().toISOString(),
    })
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .eq("status", "open");
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/reports");
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
  return { ok: true };
}
