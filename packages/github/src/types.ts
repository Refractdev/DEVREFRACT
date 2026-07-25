/** GitHub Check payload shape (kept local — github must not import engine) */
export interface GitHubCheckCopy {
  title: string;
  summary: string;
  conclusion: "neutral" | "success" | "action_required" | "failure" | null;
  status: "queued" | "in_progress" | "completed";
  actions?: Array<{
    label: string;
    identifier: string;
    description?: string;
  }>;
}

export const PR_SUMMARY_MARKER = "<!-- devrefract:pr-summary -->";
