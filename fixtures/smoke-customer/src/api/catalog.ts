import { getJson } from "./client";

export async function loadCatalogSku(sku: string) {
  return getJson(`/api/catalog/${sku}`);
}
