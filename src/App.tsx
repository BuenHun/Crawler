/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ScrapedItem, CrawlerConfig, CrawlRunLog, DashboardStats } from './types.js';
import Overview from './components/Overview.js';
import DataTable from './components/DataTable.js';
import ScraperManager from './components/ScraperManager.js';
import LogViewer from './components/LogViewer.js';
import ReadmeView from './components/ReadmeView.js';
import {
  LayoutDashboard,
  Cpu,
  Database,
  Terminal,
  BookOpen,
  RefreshCw,
  Clock,
  RotateCcw,
  AlertCircle
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scrapers' | 'data' | 'logs' | 'readme'>('dashboard');
  
  // Data State
  const [items, setItems] = useState<ScrapedItem[]>([]);
  const [configs, setConfigs] = useState<CrawlerConfig[]>([]);
  const [logs, setLogs] = useState<CrawlRunLog[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalCount: 0,
    averagePrice: 0,
    averageRating: 0,
    topRatedItem: null,
    lastRunSuccess: true,
    runsCount: 0
  });

  // UI state
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanResult, setCleanResult] = useState<{ success: boolean; removedCount: number; message: string } | null>(null);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 1. Core Fetch Handler
  const fetchAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [configsRes, itemsRes, logsRes, statsRes] = await Promise.all([
        fetch('/api/configs').then(r => r.json()),
        fetch('/api/data').then(r => r.json()),
        fetch('/api/crawl/logs').then(r => r.json()),
        fetch('/api/stats').then(r => r.json())
      ]);

      setConfigs(configsRes);
      setItems(itemsRes);
      setLogs(logsRes);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed fetching dashboard data:', err);
      showAlert('error', '서버 데이터 동기화 과정에서 에러가 발생했습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Run on mount
  useEffect(() => {
    fetchAllData();

    // Polling every 5 seconds so background scheduled crawls dynamically append data onto the charts in real-time
    const interval = setInterval(() => {
      fetchAllData(true);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Show auto-dismissing alerts
  const showAlert = (type: 'success' | 'error', text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => {
      setAlertMessage(null);
    }, 4000);
  };

  // 2. Configurations Mutators
  const handleSaveConfig = async (configPayload: Partial<CrawlerConfig>) => {
    try {
      const method = configPayload.id ? 'PUT' : 'POST';
      const url = configPayload.id ? `/api/configs/${configPayload.id}` : '/api/configs';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configPayload)
      });

      if (!res.ok) throw new Error('설정 저장 실패');
      
      showAlert('success', '크롤러 수집기 설정이 성공적으로 반영되었습니다.');
      await fetchAllData(true);
    } catch (err: any) {
      showAlert('error', err.message || '설정 저장 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteConfig = async (id: string) => {
    if (!window.confirm('선택하신 수집기 설정을 정말 영구 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/configs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('설정 삭제 실패');

      showAlert('success', '수집기 설정이 삭제되었습니다.');
      await fetchAllData(true);
    } catch (err: any) {
      showAlert('error', err.message || '설정 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/configs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus })
      });

      if (!res.ok) throw new Error('동작 주기 상태 변환 실패');

      showAlert('success', !currentStatus ? '백그라운드 수집 스케줄이 정상 활성화되었습니다.' : '백그라운드 수집 스케줄이 중지되었습니다.');
      await fetchAllData(true);
    } catch (err: any) {
      showAlert('error', err.message || '스케줄 상태 갱신 실패');
    }
  };

  // 3. Crawl Trigger Action
  const handleRunCrawl = async (configId: string): Promise<{ success: boolean; log: CrawlRunLog }> => {
    const res = await fetch(`/api/crawl/run/${configId}`, { method: 'POST' });
    if (!res.ok) {
      throw new Error('크롤러 동작 실패');
    }
    const data = await res.json();
    
    // Silence sync data immediately
    fetchAllData(true);
    
    if (data.success) {
      showAlert('success', '크롤링 데이터 수집에 정상적으로 완료되었습니다.');
    } else {
      showAlert('error', '크롤러 작동 에러: ' + data.log.message);
    }
    
    return data;
  };

  // 4. Data Cleaning Trigger
  const handleCleanData = async () => {
    if (isCleaning) return;
    setIsCleaning(true);
    setCleanResult(null);

    try {
      // Simulate slight layout processing wait
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const res = await fetch('/api/data/clean', { method: 'POST' });
      if (!res.ok) throw new Error('데이터 정제 실패');

      const data = await res.json();
      setCleanResult(data);
      showAlert('success', '수집 원본 내의 결측치 및 이상치 필터 가공을 마쳤습니다.');
      await fetchAllData(true);
    } catch (err: any) {
      showAlert('error', err.message || '정제 가공 처리 오류');
    } finally {
      setIsCleaning(false);
    }
  };

  // 5. Hard Reset Database Trigger
  const handleResetDatabase = async () => {
    if (!window.confirm('전체 데이터베이스를 삭제하고 시뮬레이션 데이터 5일차 상태로 초기화하시겠습니까?')) return;
    setLoading(true);

    try {
      const res = await fetch('/api/data/reset', { method: 'POST' });
      if (!res.ok) throw new Error('DB 초기화 실패');

      const data = await res.json();
      showAlert('success', data.message);
      setCleanResult(null);
      await fetchAllData();
      setActiveTab('dashboard');
    } catch (err: any) {
      showAlert('error', err.message || '초기화 실패');
    } finally {
      setLoading(false);
    }
  };

  const getDurationInMs = (start: string, end: string) => {
    return new Date(end).getTime() - new Date(start).getTime();
  };

  return (
    <div className="min-h-screen bg-[#050506] text-slate-300 font-sans selection:bg-indigo-500/30 selection:text-white antialiased flex flex-col md:flex-row overflow-x-hidden" id="main-app-shell">
      
      {/* Dynamic Floating Global Alerts */}
      {alertMessage && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce border text-xs font-semibold ${
          alertMessage.type === 'success'
            ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/30'
            : 'bg-rose-950/90 text-rose-200 border-rose-500/30'
        } backdrop-blur-md`} id="global-toast-alert">
          <AlertCircle className={`w-5 h-5 ${alertMessage.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}`} />
          <span>{alertMessage.text}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-full md:w-24 md:min-h-screen border-b md:border-b-0 md:border-r border-white/10 bg-[#0A0A0C] flex flex-row md:flex-col items-center justify-between md:justify-start py-4 md:py-8 px-6 md:px-0 gap-6 md:gap-10 shrink-0" id="app-sidebar">
        {/* Logo */}
        <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.5)]">
          <Cpu className="w-5 h-5 text-white animate-pulse" />
        </div>

        {/* Navigation Tabs */}
        <nav className="flex flex-row md:flex-col gap-6 md:gap-8 text-[10px] font-bold tracking-wider">
          {[
            { id: 'dashboard', label: 'DASH', icon: LayoutDashboard },
            { id: 'scrapers', label: 'SETUP', icon: Cpu },
            { id: 'data', label: 'DATA', icon: Database },
            { id: 'logs', label: 'LOGS', icon: Terminal },
            { id: 'readme', label: 'GUIDE', icon: BookOpen }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setCleanResult(null);
                }}
                className={`flex flex-col items-center gap-1 cursor-pointer transition-all ${
                  isActive
                    ? 'text-indigo-400 opacity-100'
                    : 'text-slate-500 hover:text-slate-300 opacity-60 hover:opacity-100'
                }`}
                id={`tab-${tab.id}`}
              >
                <div className={`w-1 h-1 rounded-full ${isActive ? 'bg-indigo-400' : 'bg-transparent'} mb-0.5`} />
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Manual Sync */}
        <div className="flex flex-row md:flex-col items-center md:mt-auto gap-3">
          <button
            onClick={() => fetchAllData(true)}
            disabled={refreshing || loading}
            className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-xl transition-all border border-white/5 disabled:opacity-50 cursor-pointer"
            title="데이터 즉시 갱신"
            id="btn-manual-sync"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(circle_at_50%_-20%,#1e1b4b,transparent_60%)] min-h-screen overflow-y-auto" id="main-content-frame">
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-white/5 p-6 md:p-8 gap-4" id="app-workspace-header">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-widest border border-emerald-500/30 uppercase">
                System Online
              </span>
              <span className="text-xs font-mono text-slate-500">v2.4.0-STABLE</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-light tracking-tight text-white">
              Crawler <span className="font-black italic text-indigo-500">Master</span>
            </h1>
          </div>

          <div className="flex flex-col sm:items-end gap-1 w-full sm:w-auto">
            <div className="text-[10px] uppercase tracking-widest text-slate-500">
              Last Collection Cycle
            </div>
            <div className="font-mono text-sm md:text-lg text-indigo-300">
              {stats.runsCount > 0 && logs[0] ? (
                <>
                  {new Date(logs[0].startedAt).toLocaleDateString()} {new Date(logs[0].startedAt).toLocaleTimeString()}
                  <span className="text-slate-500 text-xs italic ml-1">(+{getDurationInMs(logs[0].startedAt, logs[0].endedAt)}ms)</span>
                </>
              ) : (
                'Standby'
              )}
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-6 md:p-8 max-w-[1600px] w-full mx-auto" id="app-workspace-body">
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center text-slate-500 space-y-4">
              <RefreshCw className="w-10 h-10 animate-spin text-indigo-500" />
              <p className="text-sm font-semibold text-slate-300">수집 엔진 데이터 베이스를 동기화하고 있습니다...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {activeTab === 'dashboard' && (
                <Overview stats={stats} items={items} logs={logs} />
              )}

              {activeTab === 'data' && (
                <DataTable
                  items={items}
                  onCleanData={handleCleanData}
                  isCleaning={isCleaning}
                  cleanResult={cleanResult}
                />
              )}

              {activeTab === 'scrapers' && (
                <ScraperManager
                  configs={configs}
                  onSaveConfig={handleSaveConfig}
                  onDeleteConfig={handleDeleteConfig}
                  onRunCrawl={handleRunCrawl}
                  onToggleActive={handleToggleActive}
                />
              )}

              {activeTab === 'logs' && (
                <LogViewer logs={logs} />
              )}

              {activeTab === 'readme' && (
                <ReadmeView />
              )}
            </div>
          )}
        </main>

        {/* Footer / Reset Action */}
        <footer className="border-t border-white/5 px-6 md:px-8 py-6 flex flex-col sm:flex-row items-center justify-between text-2xs text-slate-500 gap-4" id="app-footer">
          <div>
            © 2026 Web Crawler & Interactive Dashboard Core Engine. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5" />
              최근 수집: {stats.runsCount > 0 && logs[0] ? new Date(logs[0].startedAt).toLocaleTimeString() : '수집 전'}
            </span>
            {/* Database Reset Action */}
            <button
              onClick={handleResetDatabase}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-rose-950/30 text-slate-400 hover:text-rose-400 rounded-lg transition-all border border-white/10 cursor-pointer text-3xs font-bold"
              title="초기 5일간의 시뮬레이션 수집 상태로 전체 복구합니다."
              id="btn-reset-database"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              DB 시뮬레이션 복구 (Reset)
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
