/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { getDatabase, saveDatabase } from './server/db.js';
import { runScraper, generateSandboxStoreHTML } from './server/scraper.js';
import { CrawlerConfig, ScrapedItem, CrawlRunLog } from './src/types.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Global middlewares
  app.use(express.json());

  // 1. Sandbox Store Endpoint - serves dynamic, paginated e-commerce product listings for scraping testing
  app.get('/api/sandbox-store', (req, res) => {
    const category = (req.query.category as string) || 'electronics';
    const html = generateSandboxStoreHTML(category);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  // 2. Configurations API
  app.get('/api/configs', (req, res) => {
    const db = getDatabase();
    res.json(db.configs);
  });

  app.post('/api/configs', (req, res) => {
    const db = getDatabase();
    const newConfig: CrawlerConfig = {
      id: `config-${Date.now()}`,
      name: req.body.name || '새 크롤러 설정',
      url: req.body.url || 'http://localhost:3000/api/sandbox-store',
      method: req.body.method || 'static',
      interval: req.body.interval || 'once',
      nameSelector: req.body.nameSelector || '.product-title',
      priceSelector: req.body.priceSelector || '.product-price',
      ratingSelector: req.body.ratingSelector || '.product-rating',
      reviewsSelector: req.body.reviewsSelector || '.product-reviews',
      categorySelector: req.body.categorySelector || '.product-category',
      dateSelector: req.body.dateSelector || '.product-date',
      delayMs: Number(req.body.delayMs) || 500,
      retryCount: Number(req.body.retryCount) || 3,
      isActive: req.body.isActive !== undefined ? req.body.isActive : false
    };

    db.configs.push(newConfig);
    saveDatabase(db);
    res.status(201).json(newConfig);
  });

  app.put('/api/configs/:id', (req, res) => {
    const { id } = req.params;
    const db = getDatabase();
    const index = db.configs.findIndex(c => c.id === id);

    if (index === -1) {
      res.status(404).json({ error: 'Configuration not found' });
      return;
    }

    db.configs[index] = {
      ...db.configs[index],
      name: req.body.name ?? db.configs[index].name,
      url: req.body.url ?? db.configs[index].url,
      method: req.body.method ?? db.configs[index].method,
      interval: req.body.interval ?? db.configs[index].interval,
      nameSelector: req.body.nameSelector ?? db.configs[index].nameSelector,
      priceSelector: req.body.priceSelector ?? db.configs[index].priceSelector,
      ratingSelector: req.body.ratingSelector ?? db.configs[index].ratingSelector,
      reviewsSelector: req.body.reviewsSelector ?? db.configs[index].reviewsSelector,
      categorySelector: req.body.categorySelector ?? db.configs[index].categorySelector,
      dateSelector: req.body.dateSelector ?? db.configs[index].dateSelector,
      delayMs: Number(req.body.delayMs ?? db.configs[index].delayMs),
      retryCount: Number(req.body.retryCount ?? db.configs[index].retryCount),
      isActive: req.body.isActive !== undefined ? req.body.isActive : db.configs[index].isActive
    };

    saveDatabase(db);
    res.json(db.configs[index]);
  });

  app.delete('/api/configs/:id', (req, res) => {
    const { id } = req.params;
    const db = getDatabase();
    const filterConfigs = db.configs.filter(c => c.id !== id);

    if (filterConfigs.length === db.configs.length) {
      res.status(404).json({ error: 'Configuration not found' });
      return;
    }

    db.configs = filterConfigs;
    saveDatabase(db);
    res.json({ message: 'Configuration deleted successfully' });
  });

  // 3. Trigger Crawl Manually
  app.post('/api/crawl/run/:configId', async (req, res) => {
    const { configId } = req.params;
    const db = getDatabase();
    const config = db.configs.find(c => c.id === configId);

    if (!config) {
      res.status(404).json({ error: 'Configuration not found' });
      return;
    }

    try {
      console.log(`Starting manual crawl for config: ${config.name}`);
      const result = await runScraper(config);

      // Save to database
      const latestDb = getDatabase();
      
      // Update config's last run time
      const confIdx = latestDb.configs.findIndex(c => c.id === configId);
      if (confIdx !== -1) {
        latestDb.configs[confIdx].lastRunAt = result.log.startedAt;
      }

      // Add log
      latestDb.logs.push(result.log);

      // Add items if success
      if (result.success && result.items.length > 0) {
        latestDb.items.push(...result.items);
      }

      saveDatabase(latestDb);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Scraper run failed internally' });
    }
  });

  // 4. Activity Logs API
  app.get('/api/crawl/logs', (req, res) => {
    const db = getDatabase();
    // Return logs sorted by startedAt descending
    const sortedLogs = [...db.logs].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    res.json(sortedLogs);
  });

  // 5. Scraped Data API (with search and filter options)
  app.get('/api/data', (req, res) => {
    const db = getDatabase();
    let result = [...db.items];

    // Filter by category
    const category = req.query.category as string;
    if (category && category !== 'All') {
      result = result.filter(item => item.category.toLowerCase() === category.toLowerCase());
    }

    // Filter by search keyword (name or category)
    const search = req.query.search as string;
    if (search) {
      const keyword = search.toLowerCase();
      result = result.filter(item => 
        item.name.toLowerCase().includes(keyword) || 
        item.category.toLowerCase().includes(keyword)
      );
    }

    // Sort by collectedAt descending
    result.sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));

    res.json(result);
  });

  // 6. Data Cleaning & Outliers Handling
  app.post('/api/data/clean', (req, res) => {
    const db = getDatabase();
    const initialCount = db.items.length;

    // 1. Price outlier check (remove extremely unrealistic or zero/negative prices)
    // Let's filter out items where price is <= 0 or price > 10,000,000 (unless explicit)
    let cleanedItems = db.items.filter(item => item.price > 0 && item.price <= 10000000);

    // 2. Rating boundary check (enforce rating 0 to 5)
    cleanedItems = cleanedItems.map(item => ({
      ...item,
      rating: Math.min(5, Math.max(0, item.rating))
    }));

    // 3. Global deduplication (if identical name, category, price, and collectedAt occur in same run)
    const seen = new Set<string>();
    cleanedItems = cleanedItems.filter(item => {
      const key = `${item.runId}-${item.name.toLowerCase()}-${item.price}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });

    const removedCount = initialCount - cleanedItems.length;
    db.items = cleanedItems;
    saveDatabase(db);

    res.json({
      success: true,
      removedCount,
      remainingCount: cleanedItems.length,
      message: `데이터 정제가 완료되었습니다. 누적 중복 및 이상치 ${removedCount}건이 정리되었습니다.`
    });
  });

  // 7. Reset to sample seed data (extremely convenient for demonstration/testing)
  app.post('/api/data/reset', (req, res) => {
    // Delete file to trigger full seed rebuild in db.ts
    const DB_PATH = path.join(process.cwd(), 'crawler_db.json');
    if (fs.existsSync(DB_PATH)) {
      fs.unlinkSync(DB_PATH);
    }
    const freshDb = getDatabase();
    res.json({
      success: true,
      configsCount: freshDb.configs.length,
      itemsCount: freshDb.items.length,
      logsCount: freshDb.logs.length,
      message: '데이터베이스가 초기 시뮬레이션 상태로 원상복구되었습니다.'
    });
  });

  // 8. KPI statistics calculations
  app.get('/api/stats', (req, res) => {
    const db = getDatabase();
    const items = db.items;
    const logs = db.logs;

    const totalCount = items.length;
    
    // Average price
    const sumPrice = items.reduce((sum, item) => sum + item.price, 0);
    const averagePrice = totalCount > 0 ? Math.round(sumPrice / totalCount) : 0;

    // Average rating
    const sumRating = items.reduce((sum, item) => sum + item.rating, 0);
    const averageRating = totalCount > 0 ? Math.round((sumRating / totalCount) * 100) / 100 : 0;

    // Highest rating product
    let topRatedItem: ScrapedItem | null = null;
    if (totalCount > 0) {
      topRatedItem = items.reduce((top, current) => {
        if (!top) return current;
        if (current.rating > top.rating) return current;
        if (current.rating === top.rating && current.reviewsCount > top.reviewsCount) return current;
        return top;
      }, null as ScrapedItem | null);
    }

    // Last crawl run status
    const sortedLogs = [...logs].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const lastRunSuccess = sortedLogs.length > 0 ? sortedLogs[0].status === 'SUCCESS' : true;

    res.json({
      totalCount,
      averagePrice,
      averageRating,
      topRatedItem,
      lastRunSuccess,
      runsCount: logs.length
    });
  });

  // 9. Active background scheduler daemon
  // Checks active config schedules and runs them if their interval is due
  setInterval(async () => {
    const db = getDatabase();
    const now = Date.now();
    let dbUpdated = false;

    for (const config of db.configs) {
      if (!config.isActive || config.interval === 'once') continue;

      let intervalMs = 0;
      switch (config.interval) {
        case '1m': intervalMs = 60 * 1000; break;
        case '5m': intervalMs = 5 * 60 * 1000; break;
        case '1h': intervalMs = 60 * 60 * 1000; break;
        case '1d': intervalMs = 24 * 60 * 60 * 1000; break;
        default: continue;
      }

      const lastRunTime = config.lastRunAt ? new Date(config.lastRunAt).getTime() : 0;
      
      if (now - lastRunTime >= intervalMs) {
        console.log(`[Scheduler] Cron triggered automatic crawl for "${config.name}" (Interval: ${config.interval})`);
        
        try {
          const result = await runScraper(config);
          
          // Refresh DB reference inside loop to prevent overwrite issues
          const latestDb = getDatabase();
          
          const confIdx = latestDb.configs.findIndex(c => c.id === config.id);
          if (confIdx !== -1) {
            latestDb.configs[confIdx].lastRunAt = result.log.startedAt;
          }

          latestDb.logs.push(result.log);
          if (result.success && result.items.length > 0) {
            latestDb.items.push(...result.items);
          }

          saveDatabase(latestDb);
          dbUpdated = true;
          console.log(`[Scheduler] Automatic crawl completed for "${config.name}". Status: ${result.log.status}`);
        } catch (err) {
          console.error(`[Scheduler] Failed running scheduled crawler "${config.name}":`, err);
        }
      }
    }
  }, 15000); // Check every 15 seconds

  // 10. Vite asset or client middleware hosting
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Vite] Running in development mode with Vite middleware');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Express] Running in production mode, serving dist/');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Full-Stack Web Crawler and Dashboard running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
