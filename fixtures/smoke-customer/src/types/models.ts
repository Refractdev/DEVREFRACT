export type MoneyCents = number;

export interface CartLine {
  sku: string;
  title: string;
  qty: number;
  unitCents: MoneyCents;
}

export interface Cart {
  id: string;
  lines: CartLine[];
  coupon?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  tier: "guest" | "member" | "vip";
}

export interface TaxFlags {
  region: string;
  includeVat: boolean;
  holidayRate: boolean;
}

export interface CheckoutFlags {
  express: boolean;
  giftWrap: boolean;
  saveCard: boolean;
  newsletterOptIn: boolean;
}
