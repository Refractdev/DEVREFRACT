import React from "react";

export function useCart(cartId: string) {
  const [total, setTotal] = React.useState(0);
  React.useEffect(() => {
    setTotal(cartId.length * 10);
  }, [cartId]);
  return { total };
}
