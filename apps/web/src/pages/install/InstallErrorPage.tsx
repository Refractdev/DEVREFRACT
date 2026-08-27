import { ButtonLink } from "../../components/ui/Button";
import { AuthLayout } from "../../components/AuthLayout";

export function InstallErrorPage() {
  return (
    <AuthLayout
      title="Could not connect GitHub"
      lede="Finish installing from this site so GitHub can send you back with your installation. If an org admin must approve the App, wait for that, then retry."
    >
      <div className="gate-actions">
        <ButtonLink variant="primary" to="/install">
          Retry
        </ButtonLink>
        <ButtonLink variant="ghost" to="/">
          Back to Overview
        </ButtonLink>
      </div>
    </AuthLayout>
  );
}
