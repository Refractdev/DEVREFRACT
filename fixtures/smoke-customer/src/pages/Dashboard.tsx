/**
 * Merchant dashboard — state soup from iterative AI edits.
 */
import { useState } from "react";

export function Dashboard({
  userId,
  cartId,
  onOpenCheckout,
  onUserChange,
  onCartChange,
  onError,
}: {
  userId: string;
  cartId: string;
  onOpenCheckout: () => void;
  onUserChange: (id: string) => void;
  onCartChange: (id: string) => void;
  onError: (msg: string | null) => void;
}) {
  // P03 state_explosion — 5+ useState in one component
  const [greeting, setGreeting] = useState("Welcome back");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const [showTips, setShowTips] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [note, setNote] = useState("");
  // P07 dead_state — written, never meaningfully consumed in render beyond void
  const [draftBanner, setDraftBanner] = useState("DRAFT_DO_NOT_SHIP");
  void draftBanner;

  return (
    <section className="dashboard">
      <h2>{greeting}</h2>
      <label>
        User
        <input
          value={userId}
          onChange={(e) => {
            onUserChange(e.target.value);
            setGreeting(`Hello ${e.target.value}`);
          }}
        />
      </label>
      <label>
        Cart
        <input value={cartId} onChange={(e) => onCartChange(e.target.value)} />
      </label>
      <label>
        Filter
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="paid">Paid</option>
        </select>
      </label>
      <label>
        Sort
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Recent</option>
          <option value="amount">Amount</option>
        </select>
      </label>
      <label>
        Note
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button type="button" onClick={() => setShowTips(!showTips)}>
        Tips
      </button>
      <button type="button" onClick={() => setPanelOpen(!panelOpen)}>
        Panel
      </button>
      <button
        type="button"
        onClick={() => {
          setDraftBanner(`draft-${Date.now()}`);
          onError(null);
          onOpenCheckout();
        }}
      >
        Go to checkout
      </button>
      {showTips ? <p className="tips">Tip: complete KYC before express checkout.</p> : null}
      {panelOpen ? (
        <aside>
          Filter={filter} Sort={sort} Note={note}
        </aside>
      ) : null}
    </section>
  );
}
