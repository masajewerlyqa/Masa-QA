import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentUserWithProfile } from "@/lib/auth";
import { requireServiceClient } from "@/lib/supabase/service";
import { getServerLanguage } from "@/lib/language-server";
import { formatShortDate } from "@/lib/date-format";
import { ReportActions } from "./ReportActions";
import type { ReportTargetType } from "./actions";

export const dynamic = "force-dynamic";

type ReportRow = {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details: string | null;
  created_at: string;
};

type TargetGroup = {
  key: string;
  targetType: ReportTargetType;
  targetId: string;
  reports: ReportRow[];
  title: string;
  excerpt: string | null;
  href: string | null;
};

const REASON_LABEL: Record<string, string> = {
  spam: "Spam",
  abusive: "Offensive or abusive",
  misleading: "Misleading or fraudulent",
  other: "Other",
};

const TYPE_LABEL: Record<ReportTargetType, string> = {
  review: "Review",
  product: "Product",
  store: "Store",
};

async function loadOpenReports(): Promise<TargetGroup[]> {
  const service = requireServiceClient();
  const { data, error } = await service
    .from("content_reports")
    .select("id, target_type, target_id, reason, details, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: true })
    .limit(300);
  if (error || !data) return [];

  const rows = data as ReportRow[];
  const idsOf = (type: ReportTargetType) => [...new Set(rows.filter((r) => r.target_type === type).map((r) => r.target_id))];
  const reviewIds = idsOf("review");
  const productIds = idsOf("product");
  const storeIds = idsOf("store");

  const [reviews, products, stores] = await Promise.all([
    reviewIds.length
      ? service.from("reviews").select("id, product_id, title, body").in("id", reviewIds)
      : Promise.resolve({ data: [] }),
    productIds.length
      ? service.from("products").select("id, name, description").in("id", productIds)
      : Promise.resolve({ data: [] }),
    storeIds.length
      ? service.from("stores").select("id, name, slug, description").in("id", storeIds)
      : Promise.resolve({ data: [] }),
  ]);

  const reviewMap = new Map(((reviews.data ?? []) as any[]).map((r) => [r.id, r]));
  const productMap = new Map(((products.data ?? []) as any[]).map((p) => [p.id, p]));
  const storeMap = new Map(((stores.data ?? []) as any[]).map((s) => [s.id, s]));

  const groups = new Map<string, TargetGroup>();
  for (const row of rows) {
    const key = `${row.target_type}:${row.target_id}`;
    let group = groups.get(key);
    if (!group) {
      let title = "Deleted content";
      let excerpt: string | null = null;
      let href: string | null = null;
      if (row.target_type === "review") {
        const r = reviewMap.get(row.target_id);
        if (r) {
          title = r.title || "Untitled review";
          excerpt = r.body ?? null;
          href = `/product/${r.product_id}`;
        }
      } else if (row.target_type === "product") {
        const p = productMap.get(row.target_id);
        if (p) {
          title = p.name ?? "Product";
          excerpt = p.description ?? null;
          href = `/product/${p.id}`;
        }
      } else {
        const s = storeMap.get(row.target_id);
        if (s) {
          title = s.name ?? "Store";
          excerpt = s.description ?? null;
          href = s.slug ? `/store/${s.slug}` : null;
        }
      }
      group = { key, targetType: row.target_type, targetId: row.target_id, reports: [], title, excerpt, href };
      groups.set(key, group);
    }
    group.reports.push(row);
  }
  return [...groups.values()];
}

export default async function AdminReportsPage() {
  const language = getServerLanguage();
  const { profile } = await getCurrentUserWithProfile();
  if (!profile || profile.role !== "admin") redirect("/login");

  const groups = await loadOpenReports();

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl mb-2 text-primary font-luxury">Reports</h1>
        <p className="text-masa-gray font-sans">Reviews, products and stores reported by users. Resolve each within 24 hours</p>
      </div>

      <Card className="border-primary/10 shadow-sm">
        <CardHeader>
          <CardTitle className="font-luxury text-primary">Open ({groups.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {groups.length === 0 ? (
            <p className="py-8 text-center text-masa-gray font-sans">No open reports</p>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => (
                <div key={group.key} className="flex flex-col md:flex-row gap-4 p-4 border border-primary/10 rounded-lg">
                  <div className="flex-1 min-w-0 font-sans">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant="outline">{TYPE_LABEL[group.targetType]}</Badge>
                      {group.href ? (
                        <Link href={group.href} className="font-medium text-primary hover:underline">
                          {group.title}
                        </Link>
                      ) : (
                        <span className="font-medium text-masa-dark">{group.title}</span>
                      )}
                      <Badge variant="secondary">{group.reports.length} {group.reports.length === 1 ? "report" : "reports"}</Badge>
                    </div>
                    {group.excerpt ? <p className="text-sm text-masa-gray mb-3 line-clamp-3">{group.excerpt}</p> : null}
                    <ul className="space-y-1">
                      {group.reports.map((report) => (
                        <li key={report.id} className="text-sm text-masa-dark">
                          <span className="font-medium">{REASON_LABEL[report.reason] ?? report.reason}</span>
                          <span className="text-masa-gray"> ({formatShortDate(report.created_at, language)})</span>
                          {report.details ? <span className="text-masa-gray">: {report.details}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-start">
                    <ReportActions targetType={group.targetType} targetId={group.targetId} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
