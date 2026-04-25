export interface FareProduct {
  name: string;
  amount: number;
  currency: string;
  riderCategoryName?: string;
  isDefaultFareCategory?: boolean;
  fareMediaName?: string;
}

export interface FareTransfer {
  rule?: 'A_AB' | 'A_AB_B' | 'AB';
  transferProducts?: FareProduct[];
  effectiveFareLegProducts: FareProduct[][][];
}

/**
 * Summarized fare for display purposes.
 * Contains the cheapest default-category fare found.
 */
export interface FareSummary {
  /** Total minimum fare amount */
  totalAmount: number;
  /** Currency code (ISO 4217) */
  currency: string;
  /** Per-leg fares (one per transit leg) */
  legs: FareLegSummary[];
}

export interface FareLegSummary {
  /** Product name */
  name: string;
  amount: number;
  currency: string;
}
