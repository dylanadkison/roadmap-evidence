import Papa from "papaparse";
import type { FeedbackRecord } from "./types";

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";

export function parseFeedbackCsv(csv: string): FeedbackRecord[] {
  const result = Papa.parse<Record<string, unknown>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase()
  });
  if (result.errors.some((error) => error.type === "Quotes")) throw new Error("The CSV contains an unclosed quoted field.");
  if (!result.meta.fields?.includes("feedback")) throw new Error("Your CSV needs a ‘feedback’ column.");

  const rows = result.data.filter((row) => clean(row.feedback));
  if (!rows.length) throw new Error("No valid feedback rows were found in this CSV.");
  return rows.map((row, index) => {
    const rawArr = clean(row.arr).replace(/[$,]/g, "");
    const arr = rawArr && Number.isFinite(Number(rawArr)) && Number(rawArr) >= 0 ? Number(rawArr) : undefined;
    const rawDate = clean(row.date);
    const date = rawDate && !Number.isNaN(Date.parse(rawDate)) ? new Date(rawDate).toISOString().slice(0, 10) : undefined;
    return {
      feedback_id: clean(row.feedback_id) || `ROW-${index + 1}`,
      feedback: clean(row.feedback),
      account: clean(row.account) || undefined,
      source: clean(row.source) || undefined,
      arr,
      date
    };
  });
}
