import { describe, expect, it } from "vitest";
import { calculateClusterEvidence } from "./evidence";
import type { FeedbackCluster, FeedbackRecord } from "./types";

const records: FeedbackRecord[] = [
  { feedback_id: "1", feedback: "a", account: "Acme", arr: 50000, source: "Support", date: "2026-10-15" },
  { feedback_id: "2", feedback: "b", account: "Acme", arr: 50000, source: "CSM", date: "2026-09-01" },
  { feedback_id: "3", feedback: "c", account: "Beta", arr: 25000, source: "Support", date: "2026-10-01" }
];
const cluster: FeedbackCluster = { name: "Test", problem_summary: "Summary", feedback_ids: ["1", "2", "3"], themes: [], jira_problem_statement: "Problem" };

describe("calculateClusterEvidence", () => {
  const evidence = calculateClusterEvidence(cluster, records, new Date("2026-10-15"));
  it("counts mentions", () => expect(evidence.mentions).toBe(3));
  it("counts unique accounts", () => expect(evidence.uniqueAccounts).toBe(2));
  it("counts ARR once per account", () => expect(evidence.associatedArr).toBe(75000));
  it("creates a source breakdown", () => expect(evidence.sources).toEqual({ Support: 2, CSM: 1 }));
  it("counts mentions in the dataset-relative 30-day window", () => expect(evidence.recentMentions).toBe(2));
});
