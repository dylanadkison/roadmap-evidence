import { NextResponse } from "next/server";
import { clusterWithOpenAI } from "@/lib/ai";
import { calculateClusterEvidence, getDatasetMaxDate, totalUniqueAccountArr } from "@/lib/evidence";
import type { FeedbackRecord } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { records } = await request.json() as { records?: FeedbackRecord[] };
    if (!Array.isArray(records) || !records.length) return NextResponse.json({ error: "No feedback records were provided." }, { status: 400 });
    const ai = await clusterWithOpenAI(records);
    const maxDate = getDatasetMaxDate(records);
    const clusters = ai.clusters.map((cluster) => calculateClusterEvidence(cluster, records, maxDate)).sort((a, b) => b.mentions - a.mentions);
    const accounts = new Set(records.flatMap((r) => r.account ? [r.account.toLocaleLowerCase()] : []));
    return NextResponse.json({ clusters, unclassified_feedback_ids: ai.unclassified_feedback_ids, totalFeedback: records.length, uniqueAccounts: accounts.size, totalArr: totalUniqueAccountArr(records), mode: process.env.OPENAI_API_KEY ? "openai" : "mock" });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Analysis failed unexpectedly.";
    return NextResponse.json({ error: message.includes("API key") ? "The OpenAI API key is missing or invalid." : message }, { status: 500 });
  }
}
