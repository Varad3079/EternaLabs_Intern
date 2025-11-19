export interface Token {
  token_address: string;
  token_name: string;
  token_ticker: string;
  price_sol: number;
  market_cap_sol: number;
  volume_sol: number;
  liquidity_sol: number;
  transaction_count: number;
  price_1hr_change: number;
  price_24hr_change?: number;
  price_7d_change?: number;
  protocol: string;
  source?: string; // Which API this came from
  last_updated?: number; // Timestamp
}

export interface TokenResponse {
  tokens: Token[];
  next_cursor?: string;
  total?: number;
}

export interface FilterOptions {
  time_period?: '1h' | '24h' | '7d';
  min_volume?: number;
  min_liquidity?: number;
  protocol?: string;
}

export interface SortOptions {
  field: 'volume_sol' | 'price_1hr_change' | 'market_cap_sol' | 'liquidity_sol';
  order: 'asc' | 'desc';
}

export interface PaginationOptions {
  limit?: number;
  cursor?: string;
}

export interface ApiResponse {
  success: boolean;
  data?: any;
  error?: string;
}

