import { formatMoney } from "./utils/pricing";

export function CartLine({ cents }: { cents: number }) {
  return <span>{formatMoney(cents)}</span>;
}
