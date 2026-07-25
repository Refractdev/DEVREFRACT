import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="state-block loading fade-up" role="status" aria-label={label}>
      <div className="skeleton-block">
        <div className="skeleton title" />
        <div className="skeleton chart" />
        <div className="skeleton row w80" />
        <div className="skeleton row w60" />
        <div className="skeleton row w40" />
      </div>
      <span className="visually-hidden">{label}</span>
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
  hint,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  hint?: string;
}) {
  return (
    <div className="state-block fade-up" role="alert">
      <div className="empty-state">
        <span className="empty-state-icon">
          <Icon name="alert" size={20} />
        </span>
        <p className="empty-state-title">{title}</p>
        <p className="empty-state-text">{message}</p>
        {hint ? <p className="empty-state-text faint">{hint}</p> : null}
        {onRetry ? (
          <div className="empty-state-action">
            <Button onClick={onRetry}>Try again</Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function OfflineState() {
  return (
    <div className="state-block fade-up" role="status">
      <div className="empty-state">
        <span className="empty-state-icon">
          <Icon name="wifi-off" size={20} />
        </span>
        <p className="empty-state-title">You&apos;re offline</p>
        <p className="empty-state-text">
          DevRefract needs a network connection to load your data. Reconnect and
          try again.
        </p>
      </div>
    </div>
  );
}
