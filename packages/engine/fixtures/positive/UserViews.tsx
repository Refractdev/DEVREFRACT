import { useEffect, useState } from "react";

export function UserCard({ userId }: { userId: string }) {
  const [user, setUser] = useState<string | null>(null);

  // Fetch-in-Component: HTTP call inside UI component
  fetch(`/api/users/${userId}`)
    .then((r) => r.json())
    .then((data) => setUser(data.name));

  return <div>{user ?? "Loading…"}</div>;
}

export function ProfilePanel({ userId }: { userId: string }) {
  const [label, setLabel] = useState("");

  // Effect-Deps-Gap: references userId without dependency array
  useEffect(() => {
    setLabel(`user:${userId}`);
  });

  return <span>{label}</span>;
}

/** State-Explosion: many local useState hooks in one component */
export function SettingsForm() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [c, setC] = useState("");
  const [d, setD] = useState("");
  const [e, setE] = useState("");
  void setA;
  void setB;
  void setC;
  void setD;
  void setE;
  return (
    <div>
      {a}
      {b}
      {c}
      {d}
      {e}
    </div>
  );
}

/** Effect-Cleanup-Gap: timer without cleanup return */
export function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), 1000);
    void id;
  }, []);
  return <span>{n}</span>;
}
