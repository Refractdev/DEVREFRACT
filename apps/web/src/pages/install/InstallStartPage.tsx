import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { useSession } from "../../lib/SessionContext";
import { GITHUB_APP_INSTALL_URL } from "../../lib/session";

/** Connect GitHub App — separate from DevRefract login (no OAuth). */
export function InstallStartPage() {
  const navigate = useNavigate();
  const { session, setSession } = useSession();

  function openGitHubInstall() {
    window.open(GITHUB_APP_INSTALL_URL, "_blank", "noopener,noreferrer");
  }

  function continueToRepos() {
    if (!session) {
      navigate("/login");
      return;
    }
    setSession({ ...session, githubAppInstalled: true });
    navigate("/install/repos");
  }

  return (
    <div className="gate">
      <div className="gate-card">
        <p className="gate-brand">GITHUB</p>
        <h1>Connect GitHub</h1>
        <p className="lede">
          Install the DevRefract GitHub App so we can review pull requests on
          your repositories. This is not a login — your DevRefract account is
          already signed in.
        </p>
        <div className="gate-actions">
          <Button variant="primary" onClick={openGitHubInstall}>
            Install GitHub App
          </Button>
          <Button onClick={continueToRepos}>
            I&apos;ve installed — choose repositories
          </Button>
        </div>
        <p className="gate-note">
          Installed is not the same as a required check. You can enable
          protection later from Settings.
        </p>
      </div>
    </div>
  );
}
