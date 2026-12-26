import { getSupabase } from '../api/client';

export type ReportTargetType = 'review' | 'product' | 'store';
export type ReportReason = 'spam' | 'abusive' | 'misleading' | 'other';

export const REPORT_REASONS: readonly ReportReason[] = ['spam', 'abusive', 'misleading', 'other'];

export type ModerationResult = { ok: true } | { ok: false; error: string };

const UNIQUE_VIOLATION = '23505';

export async function reportContent(params: {
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details?: string | null;
}): Promise<ModerationResult> {
  const details = params.details?.trim().slice(0, 1000) || null;
  const { error } = await getSupabase().from('content_reports').insert({
    reporter_id: params.reporterId,
    target_type: params.targetType,
    target_id: params.targetId,
    reason: params.reason,
    details,
  });
  if (error && error.code !== UNIQUE_VIOLATION) return { ok: false, error: error.message };
  return { ok: true };
}

export async function blockUser(params: {
  blockerId: string;
  blockedId: string;
  reviewId: string;
}): Promise<ModerationResult> {
  const { error } = await getSupabase()
    .from('user_blocks')
    .insert({ blocker_id: params.blockerId, blocked_id: params.blockedId });
  if (error && error.code !== UNIQUE_VIOLATION) return { ok: false, error: error.message };

  return reportContent({
    reporterId: params.blockerId,
    targetType: 'review',
    targetId: params.reviewId,
    reason: 'abusive',
    details: 'Reporter blocked this user',
  });
}

export async function getHiddenReviewFilter(userId: string): Promise<{
  blockedUserIds: Set<string>;
  reportedReviewIds: Set<string>;
}> {
  const [blocks, reports] = await Promise.all([
    getSupabase().from('user_blocks').select('blocked_id').eq('blocker_id', userId),
    getSupabase()
      .from('content_reports')
      .select('target_id')
      .eq('reporter_id', userId)
      .eq('target_type', 'review'),
  ]);
  return {
    blockedUserIds: new Set((blocks.data ?? []).map((row) => row.blocked_id as string)),
    reportedReviewIds: new Set((reports.data ?? []).map((row) => row.target_id as string)),
  };
}
