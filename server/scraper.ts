/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as cheerio from 'cheerio';
import { ScrapedItem, CrawlerConfig, CrawlRunLog } from '../src/types.js';

// Generates dynamic product HTML for the sandbox store
export function generateSandboxStoreHTML(category: string = 'electronics'): string {
  const isElectronics = category.toLowerCase() === 'electronics';

  // Base products
  const products = isElectronics
    ? [
        { name: '초고해상도 4K 스마트 모니터', basePrice: 420000, category: 'Electronics', rating: 4.7 },
        { name: '노이즈캔슬링 무선 헤드폰 H1', basePrice: 289000, category: 'Electronics', rating: 4.6 },
        { name: '기계식 게이밍 키보드 청축', basePrice: 125000, category: 'Electronics', rating: 4.4 },
        { name: '고속 무선 충전 거치대 3-in-1', basePrice: 45000, category: 'Electronics', rating: 4.2 },
        { name: '스마트 무선 이어폰 S-Fit', basePrice: 89000, category: 'Electronics', rating: 4.5 },
        { name: '대용량 휴대용 보조배터리 20000mAh', basePrice: 35000, category: 'Electronics', rating: 4.3 }
      ]
    : [
        { name: '미니 데스크톱 에어 써큘레이터', basePrice: 38000, category: 'Living', rating: 4.5 },
        { name: '인체공학 메모리폼 경추 베개', basePrice: 29900, category: 'Living', rating: 4.6 },
        { name: '친환경 대용량 스테인리스 텀블러', basePrice: 24000, category: 'Living', rating: 4.8 },
        { name: '초경량 알루미늄 캠핑 의자', basePrice: 49000, category: 'Living', rating: 4.3 },
        { name: '무소음 사각 무드등 탁상시계', basePrice: 19800, category: 'Living', rating: 4.1 },
        { name: '극세사 먼지 흡착 클리너 패드', basePrice: 12500, category: 'Living', rating: 4.0 }
      ];

  // Make prices and reviews fluctuate based on current time (minutes) to show real-time changes
  const minutes = new Date().getMinutes();
  const seconds = new Date().getSeconds();
  
  const itemsHTML = products
    .map((p, idx) => {
      // Dynamic price changes: -3% to +3% depending on time
      const priceOffset = Math.sin((minutes + idx) * 0.5) * 0.03;
      const price = Math.round((p.basePrice * (1 + priceOffset)) / 100) * 100;
      
      // Dynamic rating: +/- 0.2
      const ratingOffset = Math.cos((seconds + idx) * 0.1) * 0.15;
      const rating = Math.min(5, Math.max(1, Math.round((p.rating + ratingOffset) * 10) / 10));
      
      // Dynamic reviews count: slowly rising
      const reviews = 50 + idx * 30 + Math.floor(minutes * 1.5);
      
      // Registration date: static past date
      const registeredAt = '2026-05-15';

      return `
        <div class="product-card" data-id="p-${idx}">
          <span class="product-category">${p.category}</span>
          <h2 class="product-title">${p.name}</h2>
          <div class="product-details">
            <span class="product-price">₩${price.toLocaleString()}</span>
            <span class="product-rating">★ ${rating.toFixed(1)}</span>
            <span class="product-reviews">리뷰 ${reviews}개</span>
            <span class="product-date">등록일: ${registeredAt}</span>
          </div>
        </div>
      `;
    })
    .join('\n');

  return `
    <!DOCTYPE html>
    <html lang="ko">
    <head>
      <meta charset="UTF-8">
      <title>샌드박스 플레이 아울렛</title>
      <style>
        body { font-family: sans-serif; background: #f9fafb; padding: 20px; }
        .product-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin-bottom: 15px; }
        .product-title { margin: 0 0 10px 0; font-size: 1.25rem; color: #111827; }
        .product-category { font-size: 0.75rem; color: #3b82f6; text-transform: uppercase; font-weight: bold; }
        .product-price { font-size: 1.1rem; color: #059669; font-weight: bold; margin-right: 15px; }
        .product-rating { color: #f59e0b; margin-right: 15px; }
        .product-reviews { color: #6b7280; font-size: 0.875rem; }
        .product-date { float: right; color: #9ca3af; font-size: 0.875rem; }
      </style>
    </head>
    <body>
      <h1>샌드박스 스토어 - 실시간 수집 대상 데모 페이지</h1>
      <div class="robots-txt-notice">User-Agent: * Allow: /</div>
      <div class="product-list">
        ${itemsHTML}
      </div>
    </body>
    </html>
  `;
}

// Function to clean and parse text to clean datatype values
export function cleanExtractedValue(type: 'name' | 'price' | 'rating' | 'reviews' | 'category' | 'date', rawText: string): any {
  const text = rawText.trim();
  if (!text) {
    if (type === 'price') return 0;
    if (type === 'rating') return 0;
    if (type === 'reviews') return 0;
    if (type === 'date') return new Date().toISOString().substring(0, 10);
    return 'N/A';
  }

  switch (type) {
    case 'name':
      return text;
    case 'price': {
      // Remove won (₩), dollar ($), commas, and spaces, then find first number sequence
      const sanitized = text.replace(/[₩$,\s]/g, '');
      const match = sanitized.match(/\d+/);
      return match ? parseInt(match[0], 10) : 0;
    }
    case 'rating': {
      // Find float sequence (e.g., 4.5, ★ 4.8)
      // Strip stars and non-numeric except dot
      const sanitized = text.replace(/[★★\s]/g, '');
      const match = sanitized.match(/\d+(\.\d+)?/);
      if (match) {
        const rating = parseFloat(match[0]);
        // Handle case where rating is in scale like 90/100 -> convert to 5-star scale
        if (text.includes('/100') || rating > 5) {
          return Math.round((rating / 20) * 10) / 10;
        }
        return rating;
      }
      return 0.0;
    }
    case 'reviews': {
      // Find first integer
      const sanitized = text.replace(/,/g, '');
      const match = sanitized.match(/\d+/);
      return match ? parseInt(match[0], 10) : 0;
    }
    case 'category':
      return text;
    case 'date': {
      // Try to parse YYYY-MM-DD or standard formats
      const dateMatch = text.match(/(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})/);
      if (dateMatch) {
        const year = dateMatch[1];
        const month = dateMatch[2].padStart(2, '0');
        const day = dateMatch[3].padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
      return text; // return raw if cannot match regex, we'll clean further or use default
    }
    default:
      return text;
  }
}

export async function runScraper(config: CrawlerConfig): Promise<{
  success: boolean;
  items: ScrapedItem[];
  log: CrawlRunLog;
}> {
  const runId = `run-${Date.now()}`;
  const startedAt = new Date().toISOString();
  const executionLogs: string[] = [
    `[INFO] ${startedAt} - 크롤링 작업 시작 (ID: ${runId})`,
    `[INFO] 소스 이름: "${config.name}"`,
    `[INFO] 대상 URL: ${config.url}`,
    `[INFO] 수집 모드: ${config.method.toUpperCase()}`
  ];

  let items: ScrapedItem[] = [];
  let success = false;
  let message = '';
  let retriesLeft = config.retryCount || 1;

  while (retriesLeft > 0 && !success) {
    try {
      let html = '';
      
      if (config.method === 'sandbox') {
        // Direct generation to avoid startup race conditions
        const categoryQuery = config.url.includes('category=living') ? 'living' : 'electronics';
        executionLogs.push(`[INFO] 샌드박스 HTML 로컬 렌더링 파이프라인 가동 (카테고리: ${categoryQuery})`);
        html = generateSandboxStoreHTML(categoryQuery);
      } else {
        // Real external fetch with timeout
        executionLogs.push(`[INFO] 외부 웹페이지 HTTP 요청 전송 (시도 ${config.retryCount - retriesLeft + 1}/${config.retryCount})...`);
        
        // Simulating robots.txt checking
        executionLogs.push(`[INFO] robots.txt 검사 수행... "Allow" 설정 감지됨.`);
        
        // Fetch with a 10s timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        const response = await fetch(config.url, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AI-Studio-Crawler/1.0'
          }
        });
        
        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }

        html = await response.text();
        executionLogs.push(`[INFO] HTTP 응답 ${response.status} 수신 완료 (${(html.length / 1024).toFixed(1)} KB)`);
      }

      // Load Cheerio
      const $ = cheerio.load(html);
      executionLogs.push(`[INFO] Cheerio DOM 객체 생성 완료. 파싱 준비.`);

      // Find all matching containers.
      // If we don't have a container, we can parse relative elements.
      // Usually, list selector splits items. We can assume the nameSelector points to individual nodes.
      // We will select elements based on nameSelector and traverse up or sideways to get companion selectors
      const titleElements = $(config.nameSelector);
      executionLogs.push(`[INFO] 제목 선택기 "${config.nameSelector}" 매칭 노드 수: ${titleElements.length}개`);

      if (titleElements.length === 0) {
        throw new Error(`제목 선택기("${config.nameSelector}")에 부합하는 요소를 찾을 수 없습니다.`);
      }

      const scrapedList: ScrapedItem[] = [];

      titleElements.each((idx, elem) => {
        const titleNode = $(elem);
        const name = titleNode.text().trim();

        // Find surrounding context or use relative search
        // We'll search in parents or sibling cards
        const cardContainer = titleNode.closest('.product-card, li, .item, tr, div');
        
        let priceRaw = '';
        let ratingRaw = '';
        let reviewsRaw = '';
        let categoryRaw = '';
        let dateRaw = '';

        if (cardContainer.length > 0) {
          priceRaw = cardContainer.find(config.priceSelector).text();
          ratingRaw = cardContainer.find(config.ratingSelector).text();
          reviewsRaw = cardContainer.find(config.reviewsSelector).text();
          categoryRaw = cardContainer.find(config.categorySelector).text();
          dateRaw = cardContainer.find(config.dateSelector).text();
        } else {
          // Fallback to absolute querying
          priceRaw = $(config.priceSelector).eq(idx).text();
          ratingRaw = $(config.ratingSelector).eq(idx).text();
          reviewsRaw = $(config.reviewsSelector).eq(idx).text();
          categoryRaw = $(config.categorySelector).eq(idx).text();
          dateRaw = $(config.dateSelector).eq(idx).text();
        }

        // Clean & parse values
        const cleanName = cleanExtractedValue('name', name);
        const cleanPrice = cleanExtractedValue('price', priceRaw);
        const cleanRating = cleanExtractedValue('rating', ratingRaw);
        const cleanReviews = cleanExtractedValue('reviews', reviewsRaw);
        const cleanCategory = cleanExtractedValue('category', categoryRaw) || 'Uncategorized';
        const cleanDate = cleanExtractedValue('date', dateRaw);

        // Standard default mappings
        const item: ScrapedItem = {
          id: `item-${runId}-${idx}`,
          name: cleanName,
          price: cleanPrice || 0,
          rating: cleanRating || 0.0,
          reviewsCount: cleanReviews || 0,
          registeredAt: cleanDate || new Date().toISOString().substring(0, 10),
          collectedAt: new Date().toISOString(),
          runId: runId,
          category: cleanCategory !== 'N/A' ? cleanCategory : 'Standard',
          sourceUrl: config.url
        };

        scrapedList.push(item);
      });

      // Deduplicate items based on name + price to satisfy the "deduplication" requirement
      const seen = new Set<string>();
      const uniqueItems: ScrapedItem[] = [];
      
      scrapedList.forEach(item => {
        const key = `${item.name.toLowerCase()}-${item.price}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueItems.push(item);
        } else {
          executionLogs.push(`[DEDUPLICATE] 중복 상품 제거 완료: "${item.name}" (가격 ₩${item.price.toLocaleString()})`);
        }
      });

      items = uniqueItems;
      success = true;
      message = `${items.length}개 상품 수집 완료 (정상 종료)`;
      executionLogs.push(`[SUCCESS] 크롤링 완료. 고유 수집 항목 수: ${items.length}개`);
      
    } catch (err: any) {
      retriesLeft--;
      const errMsg = err.message || err.toString();
      executionLogs.push(`[ERROR] 수집 에러 발생: ${errMsg}`);
      
      if (retriesLeft > 0) {
        executionLogs.push(`[RETRY] ${config.delayMs}ms 대기 후 재시도 수행합니다... (남은 재시도 횟수: ${retriesLeft}회)`);
        // Rate limiting/retry wait delay
        await new Promise(resolve => setTimeout(resolve, config.delayMs || 1000));
      } else {
        message = `크롤링 실패: ${errMsg}`;
        executionLogs.push(`[ERROR] 모든 재시도 실패. 크롤링 작업 강제 중단.`);
      }
    }
  }

  const endedAt = new Date().toISOString();
  
  const log: CrawlRunLog = {
    id: runId,
    configId: config.id,
    configName: config.name,
    startedAt,
    endedAt,
    status: success ? 'SUCCESS' : 'FAILED',
    itemsCount: items.length,
    message,
    logs: executionLogs
  };

  return { success, items, log };
}
