export interface FeedbackRecord {
  feedback_id: string;
  date?: string;
  account?: string;
  arr?: number;
  source?: string;
  feedback: string;
}

export interface FeedbackCluster {
  name: string;
  problem_summary: string;
  feedback_ids: string[];
  themes: string[];
  jira_problem_statement: string;
  confidence?: number;
  secondary_cluster?: string;
}

export interface ClusterEvidence extends FeedbackCluster {
  mentions: number;
  uniqueAccounts: number;
  associatedArr?: number;
  recentMentions: number;
  sources: Record<string, number>;
  records: FeedbackRecord[];
}

export interface AnalysisResult {
  clusters: ClusterEvidence[];
  unclassified_feedback_ids: string[];
  totalFeedback: number;
  uniqueAccounts: number;
  totalArr?: number;
  mode: "openai" | "mock";
}
