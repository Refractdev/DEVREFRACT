import { createContext, useContext, type ReactNode } from "react";
import type { MemoryAccount, MemoryOverview, MemoryRepository } from "@devrefract/shared";
import type { Session } from "./session";
import type { WorkspaceSnapshot } from "./memoryApi";

export type MemoryContext = {
  overview: MemoryOverview;
  repositories: MemoryRepository[];
  account: MemoryAccount;
  session: Session;
  workspace: WorkspaceSnapshot | null;
  reload: () => void;
  /** Soft refresh — no full-page loading gate. */
  refresh: () => void;
  /** Patch one repo in memory after a settings write (no reload). */
  replaceRepository: (repository: MemoryRepository) => void;
};

const Ctx = createContext<MemoryContext | null>(null);

export function MemoryDataProvider({
  value,
  children,
}: {
  value: MemoryContext;
  children: ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMemoryData(): MemoryContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMemoryData outside MemoryDataProvider");
  return ctx;
}
