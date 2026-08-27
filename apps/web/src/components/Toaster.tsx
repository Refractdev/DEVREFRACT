import { useEffect } from "react";
import { Icon } from "./ui/Icon";
import { useToast, type ToastItem, type ToastTone } from "../lib/ToastContext";

const DISMISS_MS: Record<ToastTone, number> = {
  info: 4500,
  success: 4500,
  warning: 7000,
  error: 8000,
};

function toneIcon(tone: ToastTone): "check" | "alert" | "dot" {
  if (tone === "success") return "check";
  if (tone === "warning" || tone === "error") return "alert";
  return "dot";
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const ms = DISMISS_MS[item.tone];
    const t = window.setTimeout(() => onDismiss(item.id), ms);
    return () => window.clearTimeout(t);
  }, [item.id, item.tone, onDismiss]);

  return (
    <div className={`toast toast-${item.tone}`} role="status">
      <Icon name={toneIcon(item.tone)} size={14} className="toast-icon" />
      <p className="toast-message">{item.message}</p>
      {item.actionLabel && item.onAction ? (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            item.onAction?.();
            onDismiss(item.id);
          }}
        >
          {item.actionLabel}
        </button>
      ) : null}
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss"
        onClick={() => onDismiss(item.id)}
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}

export function Toaster() {
  const { toasts, dismiss } = useToast();
  if (toasts.length === 0) return null;
  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>
  );
}
