import { ButtonLink } from "../../components/ui/Button";
import { Logo } from "../../components/ui/Logo";

/** AUTH-DENIED */
export function DeniedPage() {
  return (
    <div className="gate">
      <div className="gate-card">
        <Logo variant="mark" size={30} className="gate-logo" />
        <h1>No access</h1>
        <p className="lede">
          This account can&apos;t enter Refract yet. Check GitHub permissions,
          or try another account.
        </p>
        <div className="gate-actions">
          <ButtonLink variant="primary" to="/login">
            Back to sign in
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
