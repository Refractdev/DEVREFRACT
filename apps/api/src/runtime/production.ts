import { isProductionRuntime } from "@devrefract/database";

export function assertProductionApiRuntime(): void {
  if (!isProductionRuntime()) return;
  if (process.env.DEVREFRACT_API_AUTH === "off") {
    throw new Error(
      "DEVREFRACT_API_AUTH=off is forbidden when NODE_ENV=production",
    );
  }
  if (process.env.DEVREFRACT_GITHUB_MODE === "recording") {
    throw new Error(
      "DEVREFRACT_GITHUB_MODE=recording is forbidden when NODE_ENV=production",
    );
  }
  if (!process.env.GITHUB_APP_ID || !process.env.GITHUB_APP_PRIVATE_KEY) {
    throw new Error(
      "GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY are required when NODE_ENV=production",
    );
  }
  if (!process.env.GITHUB_WEBHOOK_SECRET) {
    throw new Error(
      "GITHUB_WEBHOOK_SECRET is required when NODE_ENV=production",
    );
  }
}
