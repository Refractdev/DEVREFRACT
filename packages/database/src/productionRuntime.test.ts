import { afterEach, describe, expect, it } from "vitest";
import { assertProductionStoreEnv } from "./productionRuntime.js";

describe("production store env", () => {
  const prev = {
    NODE_ENV: process.env.NODE_ENV,
    DEVREFRACT_STORE: process.env.DEVREFRACT_STORE,
    DEVREFRACT_MEMORY_DEMO: process.env.DEVREFRACT_MEMORY_DEMO,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };

  afterEach(() => {
    process.env.NODE_ENV = prev.NODE_ENV;
    process.env.DEVREFRACT_STORE = prev.DEVREFRACT_STORE;
    process.env.DEVREFRACT_MEMORY_DEMO = prev.DEVREFRACT_MEMORY_DEMO;
    process.env.SUPABASE_URL = prev.SUPABASE_URL;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prev.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("does not throw outside production", () => {
    process.env.NODE_ENV = "test";
    delete process.env.SUPABASE_URL;
    expect(() => assertProductionStoreEnv()).not.toThrow();
  });

  it("refuses memory store in production", () => {
    process.env.NODE_ENV = "production";
    process.env.DEVREFRACT_STORE = "memory";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
    expect(() => assertProductionStoreEnv()).toThrow(/memory/);
  });

  it("refuses missing Supabase in production", () => {
    process.env.NODE_ENV = "production";
    delete process.env.DEVREFRACT_STORE;
    delete process.env.DEVREFRACT_MEMORY_DEMO;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(() => assertProductionStoreEnv()).toThrow(/SUPABASE_URL/);
  });
});
