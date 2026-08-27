import { useEffect } from "react";
import { ButtonLink } from "../../components/ui/Button";
import { AuthLayout } from "../../components/AuthLayout";
import { useSession } from "../../lib/SessionContext";

export function LogoutPage() {
  const { signOut } = useSession();
  useEffect(() => {
    signOut();
  }, [signOut]);

  return (
    <AuthLayout title="Signed out" lede="Session cleared on this device.">
      <div className="gate-actions">
        <ButtonLink variant="primary" to="/login">
          Sign in
        </ButtonLink>
      </div>
    </AuthLayout>
  );
}
