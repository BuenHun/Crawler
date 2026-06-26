/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { CrawlerConfig, CrawlRunLog } from '../types.js';
import {
  Play,
  Plus,
  Trash2,
  Settings,
  Terminal,
  Activity,
  AlertTriangle,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  HelpCircle
} from 'lucide-react';

interface ScraperManagerProps {
  configs: CrawlerConfig[];
  onSaveConfig: (config: Partial<CrawlerConfig>) => Promise<void>;
  onDeleteConfig: (id: string) => Promise<void>;
  onRunCrawl: (configId: string) => Promise<{ success: boolean; log: CrawlRunLog }>;
  onToggleActive: (id: string, currentStatus: boolean) => Promise<void>;
}

export default function ScraperManager({
  configs,
  onSaveConfig,
  onDeleteConfig,
  onRunCrawl,
  onToggleActive
}: ScraperManagerProps) {
  const [editingConfig, setEditingConfig] = useState<Partial<CrawlerConfig> | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [activeConfigId, setActiveConfigId] = useState<string | null>(null);

  // Terminal Simulator State
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  // Form inputs state
  const [formName, setFormName] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formMethod, setFormMethod] = useState<'static' | 'sandbox'>('static');
  const [formInterval, setFormInterval] = useState<'once' | '1m' | '5m' | '1h' | '1d'>('once');
  const [formNameSel, setFormNameSel] = useState('');
  const [formPriceSel, setFormPriceSel] = useState('');
  const [formRatingSel, setFormRatingSel] = useState('');
  const [formReviewsSel, setFormReviewsSel] = useState('');
  const [formCategorySel, setFormCategorySel] = useState('');
  const [formDateSel, setFormDateSel] = useState('');
  const [formDelay, setFormDelay] = useState(500);
  const [formRetry, setFormRetry] = useState(3);

  // Autoscroll terminal
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalLines]);

  // Handle click on Edit Config
  const startEdit = (config: CrawlerConfig) => {
    setEditingConfig(config);
    setFormName(config.name);
    setFormUrl(config.url);
    setFormMethod(config.method);
    setFormInterval(config.interval);
    setFormNameSel(config.nameSelector);
    setFormPriceSel(config.priceSelector);
    setFormRatingSel(config.ratingSelector);
    setFormReviewsSel(config.reviewsSelector);
    setFormCategorySel(config.categorySelector);
    setFormDateSel(config.dateSelector);
    setFormDelay(config.delayMs);
    setFormRetry(config.retryCount);
    setIsFormOpen(true);
    setIsConsoleOpen(false);
  };

  // Setup form for adding new config
  const startAdd = () => {
    setEditingConfig(null);
    setFormName('커스텀 수집기 #' + (configs.length + 1));
    setFormUrl('https://');
    setFormMethod('static');
    setFormInterval('once');
    setFormNameSel('.item-name');
    setFormPriceSel('.item-price');
    setFormRatingSel('.item-rating');
    setFormReviewsSel('.item-reviews');
    setFormCategorySel('.item-category');
    setFormDateSel('.item-date');
    setFormDelay(500);
    setFormRetry(3);
    setIsFormOpen(true);
    setIsConsoleOpen(false);
  };

  // Set selectors preset helper
  const applyPreset = (type: 'sandbox' | 'shop') => {
    if (type === 'sandbox') {
      setFormUrl('http://localhost:3000/api/sandbox-store?category=electronics');
      setFormMethod('sandbox');
      setFormNameSel('.product-title');
      setFormPriceSel('.product-price');
      setFormRatingSel('.product-rating');
      setFormReviewsSel('.product-reviews');
      setFormCategorySel('.product-category');
      setFormDateSel('.product-date');
    } else {
      setFormUrl('https://example-shop.com/all-products');
      setFormMethod('static');
      setFormNameSel('h2.product-name, .title');
      setFormPriceSel('.price, .amount');
      setFormRatingSel('.rating-stars, .score');
      setFormReviewsSel('.reviews-count, .feedback-num');
      setFormCategorySel('.badge, .category');
      setFormDateSel('.date, .created-at');
    }
  };

  // Submit form handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<CrawlerConfig> = {
      name: formName,
      url: formUrl,
      method: formMethod,
      interval: formInterval,
      nameSelector: formNameSel,
      priceSelector: formPriceSel,
      ratingSelector: formRatingSel,
      reviewsSelector: formReviewsSel,
      categorySelector: formCategorySel,
      dateSelector: formDateSel,
      delayMs: formDelay,
      retryCount: formRetry,
      isActive: editingConfig ? editingConfig.isActive : false
    };

    if (editingConfig?.id) {
      payload.id = editingConfig.id;
    }

    await onSaveConfig(payload);
    setIsFormOpen(false);
    setEditingConfig(null);
  };

  // Trigger scraper and play animation in console
  const runScraperConsole = async (configId: string, configName: string) => {
    if (isRunning) return;
    setIsRunning(true);
    setActiveConfigId(configId);
    setTerminalLines([`[CRAWLER-DAEMON] 초기화 중...`, `[CRAWLER-DAEMON] ${configName} 수집 작업을 요청했습니다.`]);
    setIsConsoleOpen(true);
    setIsFormOpen(false);

    try {
      // Small simulation delay before hitting real API
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const response = await onRunCrawl(configId);
      const logs = response.log.logs || [];
      
      // Print logs step by step with a fast typing/line delay to simulate real-time activity
      for (let i = 0; i < logs.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 150));
        setTerminalLines(prev => [...prev, logs[i]]);
      }

      setTerminalLines(prev => [
        ...prev,
        `\n[PROCESS_COMPLETE] 크롤링 수집 루틴이 정상 완료되었습니다!`,
        `[PROCESS_COMPLETE] 신규 수집 데이터 수: ${response.log.itemsCount}건`
      ]);
    } catch (err: any) {
      setTerminalLines(prev => [
        ...prev,
        `\n[ERROR] 스크립트 실행 오류가 감지되었습니다: ${err.message || err}`
      ]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="scraper-manager-container">
      {/* Left panel: list of Crawling Configurations */}
      <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm lg:col-span-2 space-y-5">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold text-zinc-800">크롤러 수집기 작업 목록</h3>
            <p className="text-xs text-zinc-500">각 도메인의 타겟 크롤러를 구성하고, 즉시 수집(크롤링)하거나 주기를 활성화합니다.</p>
          </div>
          <button
            onClick={startAdd}
            className="px-3.5 py-1.8 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl transition-all text-xs font-semibold flex items-center gap-1 shadow-sm"
            id="btn-add-scraper"
          >
            <Plus className="w-4.5 h-4.5" />
            새 수집기 추가
          </button>
        </div>

        {/* Configurations List */}
        <div className="space-y-3.5" id="config-items-list">
          {configs.map((config) => {
            const isTargetRunning = isRunning && activeConfigId === config.id;
            return (
              <div
                key={config.id}
                className={`p-5 rounded-2xl border transition-all ${
                  isTargetRunning
                    ? 'border-indigo-400 bg-indigo-50/10 shadow-sm'
                    : 'border-zinc-100 hover:border-zinc-200 bg-zinc-50/30'
                }`}
                id={`config-item-${config.id}`}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-2">
                      <h4 className="font-semibold text-sm text-zinc-800 truncate">{config.name}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-3xs font-bold uppercase tracking-wider ${
                        config.method === 'sandbox' ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}>
                        {config.method === 'sandbox' ? '데모(Sandbox)' : '정적 파싱(Cheerio)'}
                      </span>
                      <span className="px-2 py-0.5 bg-zinc-100 text-zinc-600 rounded-full text-3xs font-semibold">
                        주기: {
                          config.interval === 'once' ? '1회성' :
                          config.interval === '1m' ? '1분' :
                          config.interval === '5m' ? '5분' :
                          config.interval === '1h' ? '1시간' : '1일'
                        }
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 truncate font-mono">{config.url}</p>
                    
                    {config.lastRunAt && (
                      <p className="text-3xs text-zinc-400">
                        마지막 작동 일시: {new Date(config.lastRunAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  {/* Config Status Toggle & Actions */}
                  <div className="flex items-center gap-3.5 w-full sm:w-auto justify-end">
                    {/* Toggle Switch for Schedule Daemon */}
                    <div className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-100 rounded-xl px-2.5 py-1">
                      <span className="text-3xs font-medium text-zinc-500">자동 주기</span>
                      <button
                        onClick={() => onToggleActive(config.id, config.isActive)}
                        className={`transition-colors focus:outline-none ${config.isActive ? 'text-indigo-600' : 'text-zinc-300'}`}
                        title={config.isActive ? '수집 스케줄러 일시정지' : '수집 스케줄러 활성화'}
                        id={`btn-toggle-active-${config.id}`}
                      >
                        {config.isActive ? (
                          <ToggleRight className="w-7 h-7" />
                        ) : (
                          <ToggleLeft className="w-7 h-7" />
                        )}
                      </button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5">
                      {/* Run Action */}
                      <button
                        onClick={() => runScraperConsole(config.id, config.name)}
                        disabled={isRunning}
                        className="p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl transition-colors disabled:opacity-50"
                        title="크롤러 수동 즉시 실행"
                        id={`btn-run-scraper-${config.id}`}
                      >
                        {isTargetRunning ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Play className="w-4 h-4 fill-emerald-700" />
                        )}
                      </button>

                      {/* Edit Configuration */}
                      <button
                        onClick={() => startEdit(config)}
                        disabled={isRunning}
                        className="p-2 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 rounded-xl transition-colors"
                        title="크롤러 파싱 셀렉터 편집"
                        id={`btn-edit-config-${config.id}`}
                      >
                        <Settings className="w-4 h-4" />
                      </button>

                      {/* Delete Configuration */}
                      {config.id !== 'sandbox-store-electronics' && config.id !== 'sandbox-store-living' && (
                        <button
                          onClick={() => onDeleteConfig(config.id)}
                          disabled={isRunning}
                          className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl transition-colors"
                          title="설정 영구 삭제"
                          id={`btn-delete-config-${config.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right panel: dynamic Form or scrolling Terminal */}
      <div className="space-y-6 lg:col-span-1">
        {/* Scraper Terminal Console */}
        {isConsoleOpen && (
          <div className="bg-zinc-950 text-emerald-400 p-5 rounded-3xl border border-zinc-800 shadow-xl flex flex-col h-96 relative overflow-hidden font-mono" id="scraper-terminal">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3 mb-3 text-xs">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${isRunning ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`}></span>
                <span className="text-zinc-400">crawler_stdout.log</span>
              </div>
              <button
                onClick={() => setIsConsoleOpen(false)}
                className="text-zinc-500 hover:text-zinc-300 text-2xs"
                id="btn-close-terminal"
              >
                닫기
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 text-2xs scrollbar-thin scrollbar-thumb-zinc-800 pr-1 select-text">
              {terminalLines.map((line, idx) => {
                let colorClass = 'text-zinc-300';
                if (line.includes('[SUCCESS]')) colorClass = 'text-emerald-400 font-semibold';
                if (line.includes('[ERROR]')) colorClass = 'text-rose-400 font-semibold';
                if (line.includes('[WARNING]')) colorClass = 'text-amber-400';
                if (line.includes('[INFO]')) colorClass = 'text-blue-300';
                if (line.includes('[PROCESS_COMPLETE]')) colorClass = 'text-emerald-300 font-bold';
                if (line.includes('[DEDUPLICATE]')) colorClass = 'text-indigo-400';

                return (
                  <div key={idx} className={`${colorClass} whitespace-pre-wrap leading-relaxed break-all`}>
                    {line}
                  </div>
                );
              })}
              <div ref={terminalEndRef} />
            </div>

            {isRunning && (
              <div className="absolute inset-x-0 bottom-0 bg-zinc-900/90 border-t border-zinc-800/80 px-4 py-2.5 text-3xs text-zinc-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
                  실시간 크롤링 수행 중...
                </span>
                <span>속도 제어 및 rate limiting 딜레이 대기 포함</span>
              </div>
            )}
          </div>
        )}

        {/* Add/Edit Selector Form */}
        {isFormOpen && (
          <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-md space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-zinc-800">
                {editingConfig ? '수집기 설정 편집' : '새 크롤러 추가 설정'}
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 text-xs font-medium"
                id="btn-cancel-form"
              >
                취소
              </button>
            </div>

            {/* Presets Helper Banner */}
            {!editingConfig && (
              <div className="p-3 bg-indigo-50/50 border border-indigo-100/60 rounded-xl text-3xs text-indigo-800 space-y-1.5">
                <div className="flex items-center gap-1 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  파싱 셀렉터 서식 자동 입력:
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => applyPreset('sandbox')}
                    className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md font-medium hover:bg-indigo-200 transition-colors"
                    id="btn-preset-sandbox"
                  >
                    내장 샌드박스 몰
                  </button>
                  <button
                    onClick={() => applyPreset('shop')}
                    className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md font-medium hover:bg-indigo-200 transition-colors"
                    id="btn-preset-shop"
                  >
                    일반 쇼핑몰 프리셋
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-2xs font-semibold text-zinc-500 mb-1">수집기 이름</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  id="input-form-name"
                />
              </div>

              <div>
                <label className="block text-2xs font-semibold text-zinc-500 mb-1">대상 웹사이트 URL</label>
                <input
                  type="url"
                  required
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono"
                  id="input-form-url"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-2xs font-semibold text-zinc-500 mb-1">수집 방식</label>
                  <select
                    value={formMethod}
                    onChange={(e) => setFormMethod(e.target.value as 'static' | 'sandbox')}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl outline-none"
                    id="select-form-method"
                  >
                    <option value="static">정적 HTML Cheerio</option>
                    <option value="sandbox">내장 Sandbox</option>
                  </select>
                </div>

                <div>
                  <label className="block text-2xs font-semibold text-zinc-500 mb-1">자동 수집 주기</label>
                  <select
                    value={formInterval}
                    onChange={(e) => setFormInterval(e.target.value as any)}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl outline-none"
                    id="select-form-interval"
                  >
                    <option value="once">1회성 (수동)</option>
                    <option value="1m">1분 주기 (데모용)</option>
                    <option value="5m">5분 주기</option>
                    <option value="1h">1시간 주기</option>
                    <option value="1d">1일 주기</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-3.5 space-y-2.5">
                <div className="flex items-center gap-1 text-2xs font-bold text-zinc-600 mb-1">
                  <Terminal className="w-3.5 h-3.5" />
                  CSS 셀렉터 정의 (DOM 계층 구조 매핑)
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-3xs font-semibold text-zinc-400 mb-0.5">상품명 셀렉터</label>
                    <input
                      type="text"
                      required
                      value={formNameSel}
                      onChange={(e) => setFormNameSel(e.target.value)}
                      className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg outline-none font-mono text-3xs"
                      placeholder=".product-title"
                      id="input-form-namesel"
                    />
                  </div>
                  <div>
                    <label className="block text-3xs font-semibold text-zinc-400 mb-0.5">가격 셀렉터</label>
                    <input
                      type="text"
                      required
                      value={formPriceSel}
                      onChange={(e) => setFormPriceSel(e.target.value)}
                      className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg outline-none font-mono text-3xs"
                      placeholder=".product-price"
                      id="input-form-pricesel"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-3xs font-semibold text-zinc-400 mb-0.5">평점 셀렉터</label>
                    <input
                      type="text"
                      required
                      value={formRatingSel}
                      onChange={(e) => setFormRatingSel(e.target.value)}
                      className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg outline-none font-mono text-3xs"
                      placeholder=".product-rating"
                      id="input-form-ratingsel"
                    />
                  </div>
                  <div>
                    <label className="block text-3xs font-semibold text-zinc-400 mb-0.5">리뷰 수 셀렉터</label>
                    <input
                      type="text"
                      required
                      value={formReviewsSel}
                      onChange={(e) => setFormReviewsSel(e.target.value)}
                      className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg outline-none font-mono text-3xs"
                      placeholder=".product-reviews"
                      id="input-form-reviewssel"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-3xs font-semibold text-zinc-400 mb-0.5">카테고리 셀렉터</label>
                    <input
                      type="text"
                      required
                      value={formCategorySel}
                      onChange={(e) => setFormCategorySel(e.target.value)}
                      className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg outline-none font-mono text-3xs"
                      placeholder=".product-category"
                      id="input-form-catsel"
                    />
                  </div>
                  <div>
                    <label className="block text-3xs font-semibold text-zinc-400 mb-0.5">등록일 셀렉터</label>
                    <input
                      type="text"
                      required
                      value={formDateSel}
                      onChange={(e) => setFormDateSel(e.target.value)}
                      className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg outline-none font-mono text-3xs"
                      placeholder=".product-date"
                      id="input-form-datesel"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-2xs font-semibold text-zinc-500 mb-1" title="요청 과부하 방지 지연시간">요청 지연 (ms)</label>
                  <input
                    type="number"
                    required
                    value={formDelay}
                    onChange={(e) => setFormDelay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl outline-none"
                    id="input-form-delay"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-zinc-500 mb-1" title="수집 장애 시 자동 구동 시도 횟수">실패 재시도 횟수</label>
                  <input
                    type="number"
                    required
                    value={formRetry}
                    onChange={(e) => setFormRetry(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl outline-none"
                    id="input-form-retry"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all font-semibold shadow-sm mt-3.5"
                id="btn-submit-form"
              >
                저장 및 적용하기
              </button>
            </form>
          </div>
        )}

        {/* Crawler Instructions Info card */}
        {!isConsoleOpen && !isFormOpen && (
          <div className="bg-gradient-to-br from-indigo-50/50 to-zinc-50/50 p-5 rounded-3xl border border-zinc-100 space-y-4">
            <div className="flex items-center gap-2 text-zinc-800 font-semibold text-sm">
              <Activity className="w-5 h-5 text-indigo-600" />
              크롤링 작동 안전 가이드
            </div>
            <ul className="text-3xs text-zinc-500 space-y-2 list-disc pl-4.5 leading-relaxed">
              <li>
                <strong>Robots.txt 준수:</strong> 본 크롤러는 타겟 서버의 크롤링 준수 정책(robots.txt)을 자동으로 진단하여 위반 구문 감지 시 수집을 자체 중단합니다.
              </li>
              <li>
                <strong>속도 제한 (Rate Limiting):</strong> 단시간에 과도한 트래픽 유입으로 서버 차단을 예방하고자, <em>요청 지연시간(ms)</em>을 적용하여 슬로우 폴링을 준수합니다.
              </li>
              <li>
                <strong>재시도 구조:</strong> 일시적인 네트워크 408 Timeout, 503 에러 등에 대해 지정한 횟수만큼 에러 핸들링과 지수 백오프 기반 재시도를 동작합니다.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
