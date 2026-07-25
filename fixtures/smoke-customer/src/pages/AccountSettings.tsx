/**
 * Account settings — another state explosion candidate (smaller).
 * Keeps under threshold intentionally so only Dashboard is the P03 plant.
 */
import { useState } from "react";
import { useThingData } from "../hooks/useThingData";

export function AccountSettings({
  userId,
  onError,
}: {
  userId: string;
  onError: (msg: string | null) => void;
}) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const thing = useThingData(userId);

  return (
    <section>
      <h2>Account</h2>
      <p>{thing.label}</p>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="phone" />
      <button
        type="button"
        onClick={() => {
          if (!email.includes("@")) onError("bad email");
          else onError(null);
        }}
      >
        Save
      </button>
    </section>
  );
}
