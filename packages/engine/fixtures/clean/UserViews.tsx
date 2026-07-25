import { useEffect, useState } from "react";

/** Data fetching belongs in a hook — not a Signature Instance for fetch_in_component */
export function useUser(userId: string) {
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    fetch(`/api/users/${userId}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setUser(data.name);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [userId]);

  return user;
}

export function UserCard({ userId }: { userId: string }) {
  const user = useUser(userId);
  return <div>{user ?? "Loading…"}</div>;
}

export function ProfilePanel({ userId }: { userId: string }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    setLabel(`user:${userId}`);
  }, [userId]);

  return <span>{label}</span>;
}

export function CompactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <div>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
    </div>
  );
}

export function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{n}</span>;
}
