import type { FeedbackCluster, FeedbackRecord, ClusterEvidence } from "./types";

export function calculateClusterEvidence(cluster: FeedbackCluster, allRecords: FeedbackRecord[], maxDate?: Date): ClusterEvidence {
  const ids = new Set(cluster.feedback_ids);
  const records = allRecords.filter((record) => ids.has(record.feedback_id));
  const accounts = new Map<string, number | undefined>();
  const sources: Record<string, number> = {};
  for (const record of records) {
    if (record.account) {
      const key = record.account.toLocaleLowerCase();
      const existing = accounts.get(key);
      accounts.set(key, existing ?? record.arr);
    }
    if (record.source) sources[record.source] = (sources[record.source] ?? 0) + 1;
  }
  const arrValues = [...accounts.values()].filter((value): value is number => value !== undefined);
  const cutoff = maxDate ? new Date(maxDate.getTime() - 30 * 86400000) : undefined;
  return {
    ...cluster,
    records,
    mentions: records.length,
    uniqueAccounts: accounts.size,
    associatedArr: arrValues.length ? arrValues.reduce((sum, value) => sum + value, 0) : undefined,
    sources,
    recentMentions: cutoff ? records.filter((record) => record.date && new Date(record.date) >= cutoff).length : 0
  };
}

export function getDatasetMaxDate(records: FeedbackRecord[]): Date | undefined {
  const dates = records.flatMap((r) => r.date ? [new Date(r.date)] : []);
  return dates.length ? new Date(Math.max(...dates.map((date) => date.getTime()))) : undefined;
}

export function totalUniqueAccountArr(records: FeedbackRecord[]): number | undefined {
  const accounts = new Map<string, number>();
  records.forEach((record) => {
    if (record.account && record.arr !== undefined && !accounts.has(record.account.toLocaleLowerCase())) accounts.set(record.account.toLocaleLowerCase(), record.arr);
  });
  return accounts.size ? [...accounts.values()].reduce((sum, value) => sum + value, 0) : undefined;
}
