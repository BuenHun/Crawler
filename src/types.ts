/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ScrapedItem {
  id: string;
  name: string;
  price: number;
  rating: number;
  reviewsCount: number;
  registeredAt: string; // YYYY-MM-DD
  collectedAt: string; // ISO Timestamp
  runId: string;
  category: string;
  sourceUrl: string;
}

export interface CrawlerConfig {
  id: string;
  name: string;
  url: string;
  method: 'static' | 'sandbox'; // static = cheerio HTML scrape, sandbox = local dynamic sandbox store
  interval: 'once' | '1m' | '5m' | '1h' | '1d'; // '1m', '5m' for demo, '1h', '1d' for real schedules
  nameSelector: string;
  priceSelector: string;
  ratingSelector: string;
  reviewsSelector: string;
  categorySelector: string;
  dateSelector: string;
  delayMs: number; // rate limiting delay between requests
  retryCount: number; // failure retry count
  isActive: boolean;
  lastRunAt?: string;
}

export interface CrawlRunLog {
  id: string;
  configId: string;
  configName: string;
  startedAt: string;
  endedAt: string;
  status: 'SUCCESS' | 'FAILED';
  itemsCount: number;
  message: string;
  logs: string[]; // detailed execution logs
}

export interface DashboardStats {
  totalCount: number;
  averagePrice: number;
  averageRating: number;
  topRatedItem: ScrapedItem | null;
  lastRunSuccess: boolean;
  runsCount: number;
}
