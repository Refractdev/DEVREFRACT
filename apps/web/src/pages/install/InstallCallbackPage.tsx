import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { LoadingState } from "../../components/StateBlock";
import { ButtonLink } from "../../components/ui/Button";
import { memoryApi } from "../../lib/memoryApi";
import { useSession } from "../../lib/SessionContext";
import { useToast } from "../../lib/ToastContext";

export function InstallCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { session, setSession } = useSession();
  const { toast } = useToast();
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [error, setError] = useState<string | null>(null);
  const installationId = Number(searchParams.get("installation_id"));
  const state = searchParams.get("state") ?? "";

  useEffect(() => {
    const current = sessionRef.current;
    if (!current) return;
    if (!Number.isInteger(installationId) || installationId <= 0) {
      setError("GitHub did not return an installation id.");
      return;
    }
    if (!state) {
      setError("Install session missing. Click Install GitHub App again.");
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const claimed = await memoryApi.claimInstallation({
          githubInstallationId: installationId,
          state,
        });
        if (cancelled) return;
        const { installation } = await memoryApi.getInstallation(
          claimed.githubInstallationId,
        );
        if (cancelled) return;
        setSession({
          ...current,
          githubAppInstalled: true,
          githubInstallationId: installation.githubInstallationId,
          githubAccountLogin: installation.accountLogin,
        });
        toast({ tone: "success", message: "GitHub App installed" });
        navigate("/install/repos", { replace: true });
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error
              ? e.message
              : "Could not verify this GitHub installation.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [installationId, state, navigate, setSession, toast]);

  if (error) {
    return (
      <AuthLayout title="Could not connect GitHub" lede={error}>
        <ButtonLink variant="primary" to="/install">
          Retry
        </ButtonLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Connecting GitHub">
      <LoadingState label="Verifying GitHub App…" />
    </AuthLayout>
  );
}
