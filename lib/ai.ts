import OpenAI from "openai";
import { z } from "zod";
import type { FeedbackCluster, FeedbackRecord } from "./types";

const responseSchema = z.object({
  clusters: z.array(z.object({
    name: z.string(),
    problem_summary: z.string(),
    feedback_ids: z.array(z.string()),
    themes: z.array(z.string()),
    jira_problem_statement: z.string(),
    confidence: z.number().min(0).max(1).optional(),
    secondary_cluster: z.string().optional()
  })),
  unclassified_feedback_ids: z.array(z.string()).optional().default([])
});

export async function clusterWithOpenAI(records: FeedbackRecord[]): Promise<{ clusters: FeedbackCluster[]; unclassified_feedback_ids: string[] }> {
  if (!process.env.OPENAI_API_KEY) return mockClusters(records);
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    temperature: 0.2,
    messages: [
      { role: "system", content: "You are a product research analyst. Group feedback by underlying customer problem, not keywords. Return JSON only with clusters and unclassified_feedback_ids. Each cluster must have name, problem_summary, feedback_ids, themes, jira_problem_statement, and optional confidence. Use only provided IDs. Do not calculate metrics. Leave low-confidence items unclassified." },
      { role: "user", content: JSON.stringify(records.map(({ feedback_id, feedback }) => ({ feedback_id, feedback }))) }
    ]
  });
  const content = completion.choices[0]?.message.content;
  if (!content) throw new Error("OpenAI returned an empty response.");
  const parsed = responseSchema.safeParse(JSON.parse(content));
  if (!parsed.success) throw new Error("OpenAI returned an invalid structured response.");
  const validIds = new Set(records.map((r) => r.feedback_id));
  return {
    clusters: parsed.data.clusters.map((cluster) => ({ ...cluster, feedback_ids: [...new Set(cluster.feedback_ids.filter((id) => validIds.has(id)))] })).filter((cluster) => cluster.feedback_ids.length),
    unclassified_feedback_ids: parsed.data.unclassified_feedback_ids.filter((id) => validIds.has(id))
  };
}

function mockClusters(records: FeedbackRecord[]) {
  const buckets = [
    { test: /bulk|multiple|individ|spreadsheet|mass|repet/i, name: "Manual work at scale", summary: "Teams managing large datasets are forced into repetitive, record-by-record work.", themes: ["repetitive manual updates", "spreadsheet workarounds"], jira: "Customers managing large record sets lack an efficient way to make widespread changes, creating repetitive work and external spreadsheet workflows." },
    { test: /report|export|dashboard|insight|visibility/i, name: "Reporting lacks flexibility", summary: "Customers cannot easily shape or extract the operational insights they need.", themes: ["limited reporting", "manual data exports"], jira: "Customers lack flexible reporting and export controls, slowing their ability to answer operational questions and share insights." },
    { test: /slow|load|performance|timeout|speed/i, name: "Slow product performance", summary: "Core workflows become unreliable or frustrating as customers’ data volume grows.", themes: ["slow load times", "workflow interruptions"], jira: "Customers experience degraded performance in core workflows, reducing productivity and confidence as usage scales." }
  ];
  const used = new Set<string>();
  const clusters = buckets.map((bucket) => {
    const matching = records.filter((r) => !used.has(r.feedback_id) && bucket.test.test(r.feedback));
    matching.forEach((r) => used.add(r.feedback_id));
    return { name: bucket.name, problem_summary: bucket.summary, feedback_ids: matching.map((r) => r.feedback_id), themes: bucket.themes, jira_problem_statement: bucket.jira, confidence: 0.78 };
  }).filter((cluster) => cluster.feedback_ids.length);
  if (!clusters.length) {
    const selected = records.slice(0, Math.max(1, Math.ceil(records.length * .6)));
    selected.forEach((r) => used.add(r.feedback_id));
    clusters.push({ name: "Workflow friction", problem_summary: "Customers encounter recurring friction while completing core product tasks.", feedback_ids: selected.map((r) => r.feedback_id), themes: ["workflow friction", "manual effort"], jira_problem_statement: "Customers face recurring friction in core workflows, increasing effort and reducing confidence in completing routine tasks.", confidence: 0.55 });
  }
  return { clusters, unclassified_feedback_ids: records.filter((r) => !used.has(r.feedback_id)).map((r) => r.feedback_id) };
}
