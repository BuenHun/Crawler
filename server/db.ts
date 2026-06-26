/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { ScrapedItem, CrawlerConfig, CrawlRunLog } from '../src/types.js';

interface DatabaseSchema {
  configs: CrawlerConfig[];
  items: ScrapedItem[];
  logs: CrawlRunLog[];
}

const DB_PATH = path.join(process.cwd(), 'crawler_db.json');

// Initial default configuration presets
const DEFAULT_CONFIGS: CrawlerConfig[] = [
  {
    id: 'sandbox-store-electronics',
    name: '샌드박스 몰 - 전자제품 카테고리',
    url: 'http://localhost:3000/api/sandbox-store?category=electronics',
    method: 'sandbox',
    interval: '5m',
    nameSelector: '.product-title',
    priceSelector: '.product-price',
    ratingSelector: '.product-rating',
    reviewsSelector: '.product-reviews',
    categorySelector: '.product-category',
    dateSelector: '.product-date',
    delayMs: 300,
    retryCount: 3,
    isActive: true,
    lastRunAt: '2026-06-25T15:00:00Z'
  },
  {
    id: 'sandbox-store-living',
    name: '샌드박스 몰 - 리빙/생활용품 카테고리',
    url: 'http://localhost:3000/api/sandbox-store?category=living',
    method: 'sandbox',
    interval: '1h',
    nameSelector: '.product-title',
    priceSelector: '.product-price',
    ratingSelector: '.product-rating',
    reviewsSelector: '.product-reviews',
    categorySelector: '.product-category',
    dateSelector: '.product-date',
    delayMs: 500,
    retryCount: 2,
    isActive: false
  },
  {
    id: 'external-custom-scraper',
    name: '커스텀 외부 웹사이트 수집기 (HTML 정적 파싱)',
    url: 'https://example.com/products',
    method: 'static',
    interval: 'once',
    nameSelector: 'h2.product-name, .item-title',
    priceSelector: '.price-amount, .item-price',
    ratingSelector: '.stars, .rating-score',
    reviewsSelector: '.reviews-count, .review-num',
    categorySelector: '.category-badge, .item-category',
    dateSelector: '.pub-date, .register-date',
    delayMs: 1000,
    retryCount: 3,
    isActive: false
  }
];

export function getDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to read database file. Recreating...', err);
  }

  // If file doesn't exist or error, seed and return default
  const seededDb = seedInitialData();
  saveDatabase(seededDb);
  return seededDb;
}

export function saveDatabase(db: DatabaseSchema): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write database file:', err);
  }
}

// Generates 5 days of realistic historical crawling runs with shifting prices and ratings
function seedInitialData(): DatabaseSchema {
  console.log('Seeding initial crawler database...');
  const items: ScrapedItem[] = [];
  const logs: CrawlRunLog[] = [];
  const configs = [...DEFAULT_CONFIGS];

  // Let's seed 5 runs over 5 days (June 21 to June 25, 2026)
  const baseProducts = [
    { name: '초고해상도 4K 스마트 모니터', basePrice: 420000, category: 'Electronics' },
    { name: '노이즈캔슬링 무선 헤드폰 H1', basePrice: 289000, category: 'Electronics' },
    { name: '기계식 게이밍 키보드 청축', basePrice: 125000, category: 'Electronics' },
    { name: '고속 무선 충전 거치대 3-in-1', basePrice: 45000, category: 'Electronics' },
    { name: '미니 데스크톱 에어 써큘레이터', basePrice: 38000, category: 'Living' },
    { name: '인체공학 메모리폼 경추 베개', basePrice: 29900, category: 'Living' },
    { name: '친환경 대용량 스테인리스 텀블러', basePrice: 24000, category: 'Living' },
    { name: '초경량 알루미늄 캠핑 의자', basePrice: 49000, category: 'Living' }
  ];

  const configId = 'sandbox-store-electronics';
  const configName = '샌드박스 몰 - 전자제품 카테고리';

  for (let dayOffset = 4; dayOffset >= 0; dayOffset--) {
    const runDate = new Date();
    runDate.setDate(runDate.getDate() - dayOffset);
    // Fixed times for historical run timestamps
    runDate.setHours(15, 0, 0, 0);
    const runId = `run-${Date.now() - dayOffset * 24 * 60 * 60 * 1000}`;
    const runTimestamp = runDate.toISOString();
    const dateString = runTimestamp.substring(0, 10);

    const runLogs: string[] = [
      `[INFO] ${runTimestamp} - 크롤링 작업 시작 (ID: ${runId})`,
      `[INFO] URL 접근 시도: http://localhost:3000/api/sandbox-store?category=electronics`,
      `[INFO] robots.txt 정책 확인: 허용됨 (User-Agent: *)`,
      `[INFO] HTTP 응답 200 수신. Cheerio DOM 로드 완료`
    ];

    let itemsSavedCount = 0;

    // Add items for this run
    baseProducts.forEach((p, idx) => {
      // Simulate price fluctuation (-5% to +5% trend)
      // We want to simulate a discount trend that then recovers or fluctuates
      const fluctuationFactor = 1 + (Math.sin(dayOffset + idx) * 0.04) - (dayOffset === 1 ? 0.08 : 0); // extra discount on day 1 (yesterday)
      const calculatedPrice = Math.round((p.basePrice * fluctuationFactor) / 100) * 100;

      // Rating drift (gradual increase as more reviews are added)
      const baseRating = 4.3 + (idx % 6) * 0.1;
      const ratingDrift = (4 - dayOffset) * 0.04 + (Math.cos(idx) * 0.05);
      const rating = Math.min(5, Math.max(1, Math.round((baseRating + ratingDrift) * 10) / 10));

      // Reviews count increasing
      const baseReviews = 25 + idx * 45;
      const reviewsCount = baseReviews + (4 - dayOffset) * Math.floor(5 + idx * 1.5);

      const scrapedItem: ScrapedItem = {
        id: `item-${runId}-${idx}`,
        name: p.name,
        price: calculatedPrice,
        rating: rating,
        reviewsCount: reviewsCount,
        registeredAt: '2026-05-15', // Registered earlier
        collectedAt: runTimestamp,
        runId: runId,
        category: p.category,
        sourceUrl: 'http://localhost:3000/api/sandbox-store?category=' + p.category.toLowerCase()
      };

      items.push(scrapedItem);
      itemsSavedCount++;
      runLogs.push(`[SUCCESS] 상품 수집 완료: "${p.name}" | 가격: ₩${calculatedPrice.toLocaleString()} | 평점: ★${rating} (${reviewsCount}개)`);
    });

    const runDurationMs = 450 + Math.random() * 200;
    runLogs.push(`[INFO] 크롤링 종료. 총 ${itemsSavedCount}개 항목 데이터 처리 및 정제 완료`);
    runLogs.push(`[INFO] 중복 제거 검사: 0건 제거됨`);
    runLogs.push(`[INFO] DB 저장 완료. 소요 시간: ${runDurationMs.toFixed(0)}ms`);

    // Add run log
    logs.push({
      id: runId,
      configId: configId,
      configName: configName,
      startedAt: runTimestamp,
      endedAt: new Date(runDate.getTime() + runDurationMs).toISOString(),
      status: 'SUCCESS',
      itemsCount: itemsSavedCount,
      message: `${itemsSavedCount}개 상품 수집 완료 (정상 종료)`,
      logs: runLogs
    });
  }

  // Add one failed log to demonstrate error logs in the dashboard
  const failedDate = new Date();
  failedDate.setDate(failedDate.getDate() - 2);
  failedDate.setHours(9, 30, 0, 0);
  const failedRunId = `run-failed-${Date.now() - 2.5 * 24 * 60 * 60 * 1000}`;
  logs.push({
    id: failedRunId,
    configId: 'external-custom-scraper',
    configName: '커스텀 외부 웹사이트 수집기 (HTML 정적 파싱)',
    startedAt: failedDate.toISOString(),
    endedAt: new Date(failedDate.getTime() + 1200).toISOString(),
    status: 'FAILED',
    itemsCount: 0,
    message: 'HTTP 404 Not Found - 대상 사이트 연결 실패',
    logs: [
      `[INFO] ${failedDate.toISOString()} - 크롤링 작업 시작 (ID: ${failedRunId})`,
      `[INFO] URL 접근 시도: https://example.com/products`,
      `[INFO] robots.txt 정책 확인: 허용됨`,
      `[WARNING] 외부 도메인에 연결 시도 중 (재시도 1/3)...`,
      `[WARNING] 외부 도메인에 연결 시도 중 (재시도 2/3)...`,
      `[WARNING] 외부 도메인에 연결 시도 중 (재시도 3/3)...`,
      `[ERROR] 연결 실패: Error: getaddrinfo ENOTFOUND example.com`,
      `[ERROR] 크롤링 작업이 비정상 중단되었습니다. 수집된 항목이 없습니다.`
    ]
  });

  return { configs, items, logs };
}
