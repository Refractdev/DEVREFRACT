import type { AiCodeReceipt } from "./buildAiCodeReceipt.js";

/** Short reply body for Reviewer Summons `/refract` */
export function formatSummonReply(receipt: AiCodeReceipt): string {
  const top = receipt.findings
    .slice(0, 3)
    .map((f) => `- ${f.title} — [open](${f.deepLink})`)
    .join("\n");
  return [
    "### Refract analysis (reply to `/refract`)",
    "",
    `**Gate:** ${receipt.gate}`,
    "",
    receipt.summary,
    "",
    top.length > 0 ? `**Top findings**\n\n${top}` : "_No findings on this HEAD._",
    "",
    "_Full AI Code Receipt is in the DevRefract summary comment on this PR._",
  ].join("\n");
}
