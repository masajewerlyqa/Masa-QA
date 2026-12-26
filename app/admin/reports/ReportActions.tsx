"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { resolveContentReport, type ReportDecision, type ReportTargetType } from "./actions";

const REMOVE_LABEL: Record<ReportTargetType, string> = {
  review: "Remove review",
  product: "Archive product",
  store: "Suspend store",
};

export function ReportActions({ targetType, targetId }: { targetType: ReportTargetType; targetId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function decide(decision: ReportDecision) {
    setError(null);
    startTransition(async () => {
      const result = await resolveContentReport(targetType, targetId, decision);
      if (result.ok) router.refresh();
      else setError(result.error ?? "Could not update the report");
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <Button size="sm" className="bg-primary hover:bg-primary/90" disabled={isPending} onClick={() => decide("remove")}>
          {REMOVE_LABEL[targetType]}
        </Button>
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => decide("dismiss")}>
          Dismiss
        </Button>
      </div>
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
