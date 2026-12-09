// Public donation data from the API (apps/api/src/shop/donations.controller.ts).
import { load, type Loaded } from "./shop";

export interface DonationGoal {
  title: string;
  description: string;
  /** Rupiah. */
  target: number;
  raised: number;
  donors: number;
}

export interface Supporter {
  /** Empty when the donor gave no name. */
  name: string;
  message: string;
  paidAt: string;
}

export interface DonationsOverview {
  goal: DonationGoal | null;
  supporters: Supporter[];
}

// Mirrors DonateDto in the API.
export const DONATION_LIMITS = { min: 1000, max: 10_000_000, name: 80, email: 120, message: 280 };
export const DONATION_PRESETS = [25_000, 50_000, 100_000, 250_000];

export function fetchDonations(): Promise<Loaded<DonationsOverview>> {
  return load<DonationsOverview>("/donations");
}

/** Share of the target raised, 0–100; more than the target still shows a full bar. */
export function progressPercent(goal: Pick<DonationGoal, "raised" | "target">): number {
  return goal.target > 0 ? Math.min(100, Math.floor((goal.raised / goal.target) * 100)) : 0;
}
