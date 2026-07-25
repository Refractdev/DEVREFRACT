import { useEffect } from "react";
import { ButtonLink } from "../../components/ui/Button";
import { Logo } from "../../components/ui/Logo";
import { useSession } from "../../lib/SessionContext";

/** AUTH-LOGOUT */
export function LogoutPage() {
  const { signOut } = useSession();
  useEffect(() => {
    signOut();
  }, [signOut]);

  return (
    <div className="gate">
      <div className="gate-card">
        <Logo variant="mark" size={30} className="gate-logo" />
        <h1>Signed out</h1>
        <p className="lede">Session cleared on this device.</p>
        <div className="gate-actions">
          <ButtonLink variant="primary" to="/login">
            Sign in
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
