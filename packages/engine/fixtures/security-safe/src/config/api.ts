/** Safe config — env references must not fire secret_in_source */
export const PAYMENT_API_KEY = process.env.PAYMENT_API_KEY;

export const config = {
  accessToken: process.env.ACCESS_TOKEN ?? "",
  apiKeyHint: "your-api-key",
};
