import { memoryApi } from "./memoryApi";
import {
  applyWorkspaceBootstrap,
  isOnboardingComplete,
  type Session,
} from "./session";

/** Fill install fields from server memberships when localStorage is incomplete. */
export async function hydrateSessionFromWorkspace(
  session: Session,
): Promise<Session> {
  if (isOnboardingComplete(session)) return session;
  try {
    const ws = await memoryApi.getWorkspace(session.githubInstallationId);
    if (!ws.githubInstallationId || !ws.role) return session;
    return applyWorkspaceBootstrap(session, {
      githubInstallationId: ws.githubInstallationId,
      accountLogin: ws.accountLogin ?? undefined,
      role: ws.role,
      repositories: ws.repositories,
    });
  } catch {
    return session;
  }
}
