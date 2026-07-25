/**
 * P13 dead code — never imported by the app.
 * Left from an abandoned "analytics v2" assistant branch.
 */
export function trackLegacyEvent(name: string, payload?: Record<string, unknown>) {
  console.log("[legacy-analytics]", name, payload);
  return true;
}

export function obsoleteHash(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return String(h);
}
