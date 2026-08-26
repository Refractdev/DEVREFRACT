import { ButtonLink } from "../../components/ui/Button";
import { AuthLayout } from "../../components/AuthLayout";

export function DeniedPage() {
  return (
    <AuthLayout
      title="No access"
      lede="This account cannot enter Refract yet. Check GitHub App permissions, or retry with another identity."
    >
      <div className="gate-actions">
        <ButtonLink variant="primary" to="/login">
          Back to sign in
        </ButtonLink>
      </div>
    </AuthLayout>
  );
}
