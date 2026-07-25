import { ButtonLink } from "../../components/ui/Button";

/** INST-ERROR */
export function InstallErrorPage() {
  return (
    <div className="gate">
      <div className="gate-card">
        <p className="gate-brand">GITHUB</p>
        <h1>Could not connect GitHub</h1>
        <p className="lede">
          GitHub denied a required permission, or an org admin must approve the
          App. Nothing was marked installed.
        </p>
        <div className="gate-actions">
          <ButtonLink variant="primary" to="/install">
            Retry
          </ButtonLink>
          <ButtonLink variant="ghost" to="/">
            Back to Overview
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
