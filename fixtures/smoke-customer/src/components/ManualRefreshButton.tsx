/**
 * Noisy timeout negative control: fetch in click handler — must NOT
 * fire missing_timeout (lifecycle-only detector).
 */
import { useState } from "react";

export function ManualRefreshButton({ url }: { url: string }) {
  const [ok, setOk] = useState(false);

  function onClick() {
    fetch(url)
      .then((r) => r.json())
      .then(() => setOk(true));
  }

  return (
    <button type="button" onClick={onClick}>
      {ok ? "Done" : "Refresh"}
    </button>
  );
}
