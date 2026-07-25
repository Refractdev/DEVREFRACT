/**
 * Acme Checkout Portal — root shell.
 * TODO(ai): add react-router properly later; for now just switch pages with state.
 * Generated across several assistant sessions — do not refactor without product review.
 */
import { useState } from "react";
import { CheckoutPage } from "./pages/CheckoutPage";
import { Dashboard } from "./pages/Dashboard";
import { OrdersPage } from "./pages/OrdersPage";
import { AccountSettings } from "./pages/AccountSettings";
import { PromoBanner } from "./components/PromoBanner";
import { LiveCartBadge } from "./components/LiveCartBadge";
import { ProductTeaser } from "./components/ProductTeaser";

type Page = "dash" | "checkout" | "orders" | "settings";

export function App() {
  const [page, setPage] = useState<Page>("dash");
  const [cartId, setCartId] = useState("cart_demo_001");
  const [userId, setUserId] = useState("usr_42");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [debugMode, setDebugMode] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  // P10 missing_error_boundary: no boundary wrapping route content
  return (
    <div className={`app shell theme-${theme}`} data-debug={debugMode}>
      <header className="top">
        <h1>Acme Checkout Portal</h1>
        <LiveCartBadge cartId={cartId} />
        <ProductTeaser productId="sku_demo" />
        <PromoBanner region="US-WEST" />
        <nav>
          <button type="button" onClick={() => setPage("dash")}>
            Dashboard
          </button>
          <button type="button" onClick={() => setPage("checkout")}>
            Checkout
          </button>
          <button type="button" onClick={() => setPage("orders")}>
            Orders
          </button>
          <button type="button" onClick={() => setPage("settings")}>
            Settings
          </button>
          <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            Toggle theme
          </button>
          <button type="button" onClick={() => setDebugMode(!debugMode)}>
            Debug
          </button>
        </nav>
        {lastError ? <p className="err">{lastError}</p> : null}
      </header>

      <main>
        {page === "dash" ? (
          <Dashboard
            userId={userId}
            cartId={cartId}
            onOpenCheckout={() => setPage("checkout")}
            onUserChange={setUserId}
            onCartChange={setCartId}
            onError={setLastError}
          />
        ) : null}
        {page === "checkout" ? (
          <CheckoutPage
            userId={userId}
            cartId={cartId}
            onError={setLastError}
            onDone={() => setPage("orders")}
          />
        ) : null}
        {page === "orders" ? <OrdersPage userId={userId} onError={setLastError} /> : null}
        {page === "settings" ? (
          <AccountSettings userId={userId} onError={setLastError} />
        ) : null}
      </main>
    </div>
  );
}
